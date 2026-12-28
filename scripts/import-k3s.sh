#!/usr/bin/env bash

set -euo pipefail

read -r -p "Enter image tag [dev]: " TAG
TAG="${TAG:-dev}"

if [[ ! "$TAG" =~ ^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,127}$ ]]; then
    echo "Invalid Docker image tag: $TAG"
    exit 1
fi

SERVICES=(
    "auth-service"
    "products-service"
    "orders-service"
    "api-gateway"
)

for SERVICE in "${SERVICES[@]}"; do
    IMAGE="shoply/${SERVICE}:${TAG}"

    echo "Importing ${IMAGE} into k3s..."

    docker image inspect "$IMAGE" > /dev/null

    docker save "$IMAGE" | sudo k3s ctr images import -
done

echo
echo "All images imported successfully!"

sudo k3s ctr images ls | grep "shoply/"