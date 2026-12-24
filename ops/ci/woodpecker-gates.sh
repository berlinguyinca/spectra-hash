#!/usr/bin/env bash
# Run one language suite: woodpecker-gates.sh java|javascript|python|r|cpp|csharp
#
# Toolchains the CI image does not have (JDK 25, .NET 10, R, cmake) come from conda-forge at pinned
# versions. Everything is written to a new directory under .ci-work/ in the checkout, which goes away
# with the CI job's workspace.
set -euo pipefail

suite=${1:?usage: $0 java|javascript|python|r|cpp|csharp}
cd "$(dirname "$0")/../.."
root=$PWD

mkdir -p .ci-work
work=$(mktemp -d "$root/.ci-work/$suite.XXXXXX")
app_pid=
finish() {
    status=$?
    [ -z "$app_pid" ] || kill "$app_pid" 2>/dev/null || true
    echo "== $suite: exit $status =="
    sleep 3 # the agent can drop output written just before the step ends
}
trap finish EXIT

export MAMBA_ROOT_PREFIX="$work/mamba"
mamba_url=https://github.com/mamba-org/micromamba-releases/releases/download/2.10.0-1/micromamba-linux-64
mamba_sha256=73ffc9f5294c552c6abf3c647a014e3076a19e6dccd01286302e923a1cba9d1d

# Install the given conda-forge packages and put them on PATH.
toolchain() {
    curl -fsSL --retry 3 -o "$work/micromamba" "$mamba_url"
    echo "$mamba_sha256  $work/micromamba" | sha256sum -c -
    chmod +x "$work/micromamba"
    "$work/micromamba" create -y -q -p "$work/env" --override-channels -c conda-forge "$@"
    export PATH="$work/env/bin:$PATH"
}

browser_tests() {
    export SPLASH_BASE_URL=http://localhost:10000 PLAYWRIGHT_BROWSERS_PATH="$work/browsers"
    npm --prefix web/browser-tests ci
    (cd web/browser-tests && npx playwright install chromium --only-shell)
    java -jar docker/target/splash.jar >"$work/app.log" 2>&1 &
    app_pid=$!
    if ! curl -fsS -o /dev/null --retry 30 --retry-connrefused --retry-delay 1 --max-time 2 "$SPLASH_BASE_URL"; then
        cat "$work/app.log"
        return 1
    fi
    npm --prefix web/browser-tests test
}

case "$suite" in
java)
    toolchain openjdk=25.0.5
    export JAVA_HOME="$work/env/lib/jvm" MAVEN_USER_HOME="$work/m2"
    mvn=(./mvnw -B -ntp "-Dmaven.repo.local=$work/m2/repository")
    "${mvn[@]}" clean install
    # Not modules of the root build, so build them explicitly.
    "${mvn[@]}" -f utilities/pom.xml install
    "${mvn[@]}" -f utilities/specgen/pom.xml verify
    "${mvn[@]}" -f utilities/splash-analysis/pom.xml verify
    browser_tests
    ;;
javascript)
    npm --prefix javascript test
    ;;
python)
    (cd python && python3 -m unittest discover -s tests -v)
    ;;
r)
    toolchain r-base=4.5.3 r-digest=0.6.39 r-testthat=3.3.2
    (cd "$work" && R CMD build "$root/splashR" && R CMD check --no-manual splashR_*.tar.gz)
    ;;
cpp)
    toolchain cmake=4.5.1
    cmake -S . -B "$work/build" -DBUILD_TESTING=ON
    cmake --build "$work/build" --parallel 2
    ctest --test-dir "$work/build" --output-on-failure --no-tests=error
    ;;
csharp)
    toolchain dotnet-sdk=10.0.405
    export DOTNET_ROOT="$work/env/lib/dotnet" DOTNET_CLI_HOME="$work/dotnet" NUGET_PACKAGES="$work/nuget" \
        DOTNET_CLI_TELEMETRY_OPTOUT=1
    export PATH="$DOTNET_ROOT:$PATH" # the package only adds this on shell activation
    # .NET keeps named mutexes here; the agent inherits a host path that the container does not have.
    export XDG_RUNTIME_DIR="$work/run"
    mkdir -m 700 "$XDG_RUNTIME_DIR"
    dotnet build csharp/splash.sln --configuration Release
    dotnet test csharp/SplashTests/SplashTests.csproj --configuration Release --no-build -- \
        RunConfiguration.TreatNoTestsAsError=true
    ;;
*)
    echo "unknown suite: $suite" >&2
    exit 2
    ;;
esac
