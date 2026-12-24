#!/bin/bash
set -o pipefail

NAME="splash/analysis"
IMAGE="eros.fiehnlab.ucdavis.edu/$NAME"

docker build -t ${IMAGE} --iidfile build.log --rm=true . || exit 1
ID=$(cat build.log)
docker tag $ID ${IMAGE}:latest
docker tag $ID ${NAME}:latest

echo "push: $1"
if [ "$1" == "push" ]; then
  docker push $IMAGE
else
  echo "pushing disabled!"
fi
