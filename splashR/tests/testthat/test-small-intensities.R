library(splashR)
context("Test suite")

test_that("small-intensities", {
  # tests for the SPLASH histogram issue reported in:
  # https://github.com/MassBank/MassBank-data/issues/248
  s <- cbind(mz=c(44.998, 80.0261, 93.0321, 108.0227),
             intensity=c(0.2, 0.1, 0.4, 0.3))
  expect_equal(getSplash(s), "splash10-052f-9300000000-5cd70311703e2423a1c5")

  # using MassBank scaled intensities
  # should yield the same histogram blocks but different hash block
  s <- cbind(mz=c(44.998, 80.0261, 93.0321, 108.0227),
             intensity=c(499, 249, 999, 749))
  expect_equal(getSplash(s), "splash10-052f-9300000000-a485843aed0475c0a1b9")
})

test_that("peaks at exactly 10% of the base peak are kept in the prefilter", {
  # 0.1 * 0.4 is slightly more than 0.04 in floating point. Expected values are from the Java implementation.
  s <- cbind(mz=c(1013.4178, 210.0816, 1148.4351, 175.9292, 1210.4372, 1232.0136, 546.8537, 724.8876, 1348.0285),
             intensity=c(0.4, 0.04, 0.02, 0.14, 0.1, 0.14, 0.16, 0.36, 0.38))
  expect_equal(getSplash(s), "splash10-03kb-9368030800-ebb7da71551cfab8396a")

  s <- cbind(mz=c(1239.8463, 780.8559, 827.052, 209.9637, 557.0214, 1110.2857),
             intensity=c(0.4, 0.16, 0.24, 0.4, 0.04, 0.38))
  expect_equal(getSplash(s), "splash10-0bvr-0490000120-47d688d32aaf43066bc7")
})
