cmake_minimum_required(VERSION 3.16)
project(SPLASH VERSION 1.8.5 LANGUAGES CXX)

#where are our source files
set(SOURCE_FILES
        cpp/src/splash.cpp
        cpp/src/splash.hpp
        )

find_package( OpenSSL REQUIRED )

include_directories( ${OPENSSL_INCLUDE_DIR} )

include_directories( ${OPENSSL_CRYPTO_LIBRARY} )

#build this a library
add_library(SPLASH ${SOURCE_FILES})

#link our required libraries
target_link_libraries(SPLASH ${OPENCL_LIBRARIES} ${OPENSSL_CRYPTO_LIBRARY} ${OPENSSL_SSL_LIBRARY})
target_compile_features(SPLASH PRIVATE cxx_range_for)

add_executable(splash_cli cpp/src/splashIt.cpp)
set_target_properties(splash_cli PROPERTIES OUTPUT_NAME splash)
target_compile_features(splash_cli PRIVATE cxx_std_11)
target_link_libraries(splash_cli PRIVATE SPLASH)

include(CTest)
if(BUILD_TESTING)
    add_executable(splash_tests cpp/tests/test_splash.cpp)
    target_include_directories(splash_tests PRIVATE cpp/src)
    target_compile_features(splash_tests PRIVATE cxx_std_11)
    target_compile_definitions(splash_tests PRIVATE CATCH_CONFIG_NO_POSIX_SIGNALS)
    target_link_libraries(splash_tests PRIVATE SPLASH)
    add_test(NAME splash_cpp COMMAND splash_tests)
endif()
