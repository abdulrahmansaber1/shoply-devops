# Shoply

Shoply is a NestJS microservices application with an API gateway, authentication,
products, and orders services.

## Local development

Requirements: Node.js 24, npm, and Docker Compose.

```sh
npm ci
cp .env.example .env
docker compose up -d postgres rabbitmq
```

Run each service in a separate terminal:

```sh
npm run start:dev api-gateway
npm run start:dev auth-service
npm run start:dev products-service
npm run start:dev orders-service
```

The API gateway listens on `http://localhost:3000`.

## Kubernetes

Kubernetes resources are under `k8s/base`, grouped by app and resource. The
`dev`, `staging`, and `prod` overlays contain per-deployment image and replica
patches. Build and publish the service images for your cluster, then install
PostgreSQL, RabbitMQ, and observability before applying an overlay. See
[helm/README.md](helm/README.md) for the commands. The included credentials are
development-only; configure private values and storage for other environments.

The complete local, container, Kubernetes, Helm, and operations documentation
is in [docs/devops/README.md](docs/devops/README.md).

```sh
kubectl apply -k k8s/overlays/dev
```

## Monitoring

The Helm observability chart installs Prometheus, Grafana, Loki, and Tempo. The
OpenTelemetry Collector is deployed with the Shoply Kubernetes manifests.
Install the chart first so Prometheus Operator's `ServiceMonitor` CRD exists:

```sh
helm dependency update ./helm/observability
helm upgrade --install monitoring ./helm/observability \
  --namespace monitoring --create-namespace --wait
```

Then deploy Shoply as described above. For Grafana access and credentials, see
[helm/README.md](helm/README.md).

For local OTLP/HTTP export, set `OTEL_EXPORTER_OTLP_ENDPOINT` to
`http://localhost:4318`. In Kubernetes, the app manifests use
`http://otel-collector:4318`.

## Tests

```sh
npm test
npm run test:e2e
```
