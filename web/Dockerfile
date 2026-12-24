# The SPLASH web application and REST API on port 10000, without the nginx, awstats and ssh of
# docker/Dockerfile: for hosts that already run a reverse proxy.
# Build from the repository root: docker build -f web/Dockerfile -t splash-web .
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /src
COPY . .
RUN mvn -B -ntp -pl web -am package -DskipTests -Dmaven.javadoc.skip=true && cp web/target/web-*[0-9].jar /splash.jar

FROM eclipse-temurin:25-jre
# curl is for the health check; the base image does not have it.
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*
RUN useradd --system --no-create-home --uid 10001 splash
COPY --from=build /splash.jar /opt/splash.jar
USER splash
EXPOSE 10000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s \
    CMD curl -fsS -o /dev/null http://127.0.0.1:10000/splash/it/example || exit 1
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=60", "-jar", "/opt/splash.jar"]
