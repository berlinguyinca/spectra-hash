# SPLASH JavaScript API

A JavaScript API wrapper for [SPLASH](http://splash.fiehnlab.ucdavis.edu) (SPectraL hASH), an unambiguous, database-independent spectral identifier.  

## Usage

Load jQuery before `splash.js`. Requests go to the origin that serves the page.

**Changed in 1.8.5:** earlier versions always called `http://splash.fiehnlab.ucdavis.edu`. To call a SPLASH server on another origin, set `SPLASH_BASE_URL` before loading the script:

```html
<script>var SPLASH_BASE_URL = 'https://splash.fiehnlab.ucdavis.edu';</script>
<script src="splash.js"></script>
```

* `generateSplash(spectra)` - generates Splash Key
* `validateSplash(spectra)` - validates Splash Key

Spectra must be in valid JSON object. Please refer to the [SPLASH REST documentation](http://splash.fiehnlab.ucdavis.edu/) for examples.

Run `npm test` in this directory with Node.js 22 or newer.


## Credits

This wrapper API was written by Ben Nguyen is licensed under the [BSD 3 license](https://github.com/berlinguyinca/spectra-hash/blob/master/license).