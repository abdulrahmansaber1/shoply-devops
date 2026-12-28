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
    echo "Building shoply/${SERVICE}:${TAG}..."

    docker build \
        -f "apps/${SERVICE}/Dockerfile" \
        -t "shoply/${SERVICE}:${TAG}" \
        .
done

echo
echo "All images built successfully!"

for SERVICE in "${SERVICES[@]}"; do
    echo "shoply/${SERVICE}:${TAG}"
done