# SPLASH

## The Spectral Hash

The SPLASH (SPectraL hASH) is an unambiguous, database-independent spectral identifier, just as the [InChIKey](http://www.inchi-trust.org/technical-faq/#2.7) is designed to serve as a unique identifier for chemical structures.  It contains separate blocks that define different layers of information, separated by dashes. For example, the full SPLASH of a [caffeine mass spectrum](https://massbank.eu/MassBank/RecordDisplay?id=PR100026) above is `splash10-0002-0900000000-b112e4e059e1ecf98c5f`. The first block is the SPLASH identifier, the second and third are summary blocks, and the fourth is the unique hash block.

This repository contains:

*  The current reference implementations for the SPLASH written in Java
* Additional implementations in C++, Python, C# and R
* API wrappers in Scala and JavaScript
* A Java validation tool
* A web service with REST endpoints written in Java (accessible at http://splash.fiehnlab.ucdavis.edu) with Docker build files

SPLASH has been published in Nature Biotechnology.  If using SPLASH, please cite:

> Wohlgemuth, G, et al., *SPLASH, a Hashed Identifier for Mass Spectra*. Nature Biotechnology **34**, 1099-101 (2016). [doi:10.1038/nbt.3689](http://www.nature.com/nbt/journal/v34/n11/full/nbt.3689.html)

## Contents

* [Java API](#java-api)
* [C# API](csharp)
* [C++ API](cpp)
* [Python API](python)
* [R API](splashR)
* [JavaScript API](javascript)
* [Scala API](scala)
* [Validation Tool](#validation-tool)
* [REST Service](#rest-service)




## Java API

### Requirements

- Building SPLASH, and running the web and validation applications, requires Java 25
- The `core` library runs on Java 8 or newer

### Building

To build the project, run all tests and install the SPLASH jar files in the local Maven repository, simply run:

    mvn clean install


It's a Maven project. To build for deployment:

Build the JAR (without Docker):

    mvn clean package -pl web -am

This produces the runnable Spring Boot JAR at `web/target/web-1.8.5.jar`.

Build and run the Docker image:

    ./mvnw clean package -pl docker -am
    docker build -t splash:1.8.5 docker
    docker run --rm -p 127.0.0.1:8080:80 splash:1.8.5

Open <http://localhost:8080/>.

Behind an existing reverse proxy, use the smaller image that runs only the application, on port 10000 and without root:

    docker build -f web/Dockerfile -t splash-web .

`mvn package` no longer builds or pushes the image, and `-Ddocker.push` and `-Ddocker.tag` have no effect. To build, tag and push it to the lab registry:

    cd docker && ./build.sh push your-tag

To run the JAR directly (without Docker):

    java -jar web/target/web-1.8.5.jar



### Maven Dependency

After installing SPLASH into your local Maven repository as described above, add the following dependency to your project's `pom.xml`:

    <dependency>
        <groupId>edu.ucdavis.fiehnlab.splash</groupId>
        <artifactId>core</artifactId>
        <version>1.8.5</version>
    </dependency>

Alternatively, you can use the `core` module over HTTPS without installing it locally. Add the repository and use the JitPack dependency **instead of** the local dependency above:

```xml
<repositories>
    <repository>
        <id>jitpack.io</id>
        <url>https://jitpack.io</url>
    </repository>
</repositories>

<dependencies>
    <dependency>
        <groupId>com.github.berlinguyinca.spectra-hash</groupId>
        <artifactId>core</artifactId>
        <version>master-SNAPSHOT</version>
    </dependency>
</dependencies>
```

`master-SNAPSHOT` follows the latest commit. For reproducible builds, use a commit hash of this repository as the version.


### Usage

To generate a SPLASH for the following [mass spectrum of caffeine](http://www.massbank.eu/MassBank/jsp/FwdRecord.jsp?id=PR100026) with MassBank identifier PR100026,

```
m/z        intensity
138.0641   71.59
195.0815   261.7
```

build a `Spectrum` object from a list of ion-intnsity pairs and use the `SplashFactory` to utilize the default SPLASHer:

```java
Splash splashFactory = SplashFactory.create();
Spectrum spectrum = new SpectrumImpl(Arrays.asList(new Ion(138.0641, 71.59), new Ion(195.0815, 261.7)), SpectraType.MS);
String splash = splashFactory.splashIt(spectrum);
```

Alternatively, you can also utilize the `SplashUtil` class to directly SPLASH a spectrum in a string representation:

```java
String splash = SplashUtil.splash("138.0641:71.59 195.0815:261.7", SpectraType.MS);
```

We are also providing an easy way to connect a listener to the splashing algorithm, so that you can inspect the different blocks, before they are hashed. This can be done with directly adding a SplashListener to your Splash instance or alternatively using the util like this

```java
String splash = SplashUtils.splash("138.0641:71.59 195.0815:261.7", SpectraType.MS, new SplashListener() {
    @Override
    public void eventReceived(SplashingEvent e) {}

    @Override
    public void complete(Spectrum spectrum, String splash) {}
});
```


## Validation Tool

In addition to the reference implementations, we provide a simple validation tool that is used to ensure consistent and accurate SPLASH generation between tools and implementations.

to run this tool (from the sources) please clone and build the project and afterwards run

```
java -jar validation/target/validation-1.8.5.jar
```

For example, to validate a file against thr reference implementation, run the following from the project root:

```
java -jar validation/target/validation-1.8.5.jar -c -s 2 -t ms ./base-dataset/spectra/notsplashed/test-set-v1.csv base-dataset/spectra/test-set-with-splash-v1.csv
```

The specified flags indicate:

* k = column number of the generated SPLASH
* o = column number of the spectrum ID/origin
* s = column number of the full mass spectrum in single-line string representation
* t = type of spectrum to SPLASH (default: MS)
* T = column delimiter
* X = enable debug messages

The format for single-line string spectral representation follows:

```
ion:intensity ion:intensity ...
```

## REST Service

The documentation for the REST service is available as a dedicated index page  once you start the REST server using:

```
java -jar web/target/web-1.8.5.jar
```

If you like to use the official REST API, you can find it at: http://splash.fiehnlab.ucdavis.edu


# Contributing

If you would like to contribute to this project, please feel submit issues or create a pull request.