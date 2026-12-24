# SPLASH#

A C# implementation of the [SPLASH](http://splash.fiehnlab.ucdavis.edu) (SPectraL hASH), an unambiguous, database-independent spectral identifier.  

## Compilation

Install the .NET 10 SDK. The library targets .NET 10 and .NET Standard 2.0, so .NET Framework 4.6.1 and newer can use it; the command line tool and tests need .NET 10.

From the repository root:

```sh
dotnet build csharp/splash.sln --configuration Release
dotnet test csharp/SplashTests/SplashTests.csproj --configuration Release
dotnet run --project csharp/splash/SplashRunner.csproj --configuration Release -- --help
```


## Usage

To generate a splash you need to add a reference to the assembly `Splash.dll` to your project then add the following 'using' statement:
```
using NSSplash;
```

To get the hash for a given spectrum you can call:
```
Splash splasher = new Splash();
string hash = splasher.splashIt(new Spectrum("5.0000001:1.0 5.0000005:0.5 10.02395773287:2.0 11.234568:.10", SpectrumType.MS));
```

## Credits

This library was written by Diego Pedrosa is licensed under the [BSD 3 license](https://github.com/berlinguyinca/spectra-hash/blob/master/license).