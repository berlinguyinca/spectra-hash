Run the browser tests against a local SPLASH web application. From the repository root:

```sh
./mvnw -pl web -am package
java -jar web/target/web-1.8.4.jar
```

Then, from `web/browser-tests`:

```sh
npm ci
npx playwright install chromium
npm test
```

Set `SPLASH_BASE_URL` if the application is not running at `http://localhost:10000`.
On Linux, if Chromium reports missing system libraries, run `npx playwright install-deps chromium`.
The page loads jQuery from its CDN, so the browser needs access to it.