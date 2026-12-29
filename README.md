# Shoply

Shoply is a NestJS microservices application with an API gateway, authentication,
products, and orders services. This README covers local development, container
images, Kubernetes, Helm dependencies, observability, and common operations.

## Architecture

| Component               | Responsibility                             |  Port |
| ----------------------- | ------------------------------------------ | ----: |
| API gateway             | Public HTTP entrypoint and service proxies |  3000 |
| Auth service            | Registration, login, and JWT issuance      |  3001 |
| Products service        | Products, categories, and stock            |  3002 |
| Orders service          | Cart and checkout                          |  3003 |
| PostgreSQL              | Persistent service data                    |  5432 |
| RabbitMQ                | Asynchronous service events                |  5672 |
| RabbitMQ management     | Broker administration UI                   | 15672 |
| OpenTelemetry Collector | OTLP/HTTP receiver                         |  4318 |

PostgreSQL and RabbitMQ are local Compose dependencies. In Kubernetes they are
installed from the charts under `helm/postgres` and `helm/rabbitmq`. The OTel
Collector runs in the `shoply` namespace; Prometheus, Grafana, Loki, and Tempo
run in the `monitoring` namespace.

## Requirements

- Node.js 24 and npm
- Docker with the Compose plugin
- For Kubernetes deployment: `kubectl`, Helm 3, and a cluster with a default
  StorageClass (or a configured class in the Helm values)

## Local development

Install packages, create a local environment file, and start PostgreSQL and
RabbitMQ:

```sh
npm ci
cp .env.example .env
docker compose up -d postgres rabbitmq
docker compose ps
```

Compose does not create the service-specific PostgreSQL schemas automatically
in this checkout. Create them once after Postgres is ready:

```sh
docker compose exec -T postgres psql -U postgres -d shoply -c \
  'CREATE SCHEMA IF NOT EXISTS auth; CREATE SCHEMA IF NOT EXISTS products; CREATE SCHEMA IF NOT EXISTS orders;'
```

Run each application in a separate terminal:

```sh
npm run start:dev api-gateway
npm run start:dev auth-service
npm run start:dev products-service
npm run start:dev orders-service
```

The gateway is available at <http://localhost:3000>. RabbitMQ's management UI
is at <http://localhost:15672>; the local Compose credentials are `shoply` /
`shoply`.

Configuration defaults are listed in `.env.example`: PostgreSQL, JWT, service
ports, RabbitMQ, and OTLP/HTTP endpoint. Copy it to `.env` for local overrides;
never put real credentials in Git. Compose does not start an OTel Collector. The
apps export to `http://localhost:4318`; run or port-forward a collector there to
receive local telemetry.

## Tests and checks

```sh
npm test
npm run test:e2e
npm run lint
npm run build
```

## Build application images

Each application has a multi-stage Dockerfile at
`apps/<service>/Dockerfile`. The builder and runtime use Node 24, install with
`npm ci`, and run the compiled app as a non-root user. Build images from the
repository root:

```sh
docker build -f apps/api-gateway/Dockerfile -t shoply/api-gateway:dev .
docker build -f apps/auth-service/Dockerfile -t shoply/auth-service:dev .
docker build -f apps/products-service/Dockerfile -t shoply/products-service:dev .
docker build -f apps/orders-service/Dockerfile -t shoply/orders-service:dev .
```

The Kubernetes dev overlay uses `shoply/<service>:dev` image tags. Make each
image available to your cluster before deploying. For example, load each image
into kind with `kind load docker-image shoply/api-gateway:dev` or into Minikube
with `minikube image load shoply/api-gateway:dev`. Repeat for all four images.
For a remote cluster, push the images to a registry and update the image patches
under `k8s/overlays/<environment>/patches/images/`.

The staging and production overlays currently use example `:dev` tags and
replica counts; replace those tags with immutable releases before using them
for a real deployment. Keep `package.json` and `package-lock.json` synchronized
because Docker builds use `npm ci`.

## Kubernetes layout and deployment

`k8s/base` contains shared Kubernetes resources, grouped by purpose:

- `apps/<service>/`: one Deployment and Service per application.
- `config/`: shared ConfigMap and JWT Secret.
- `networking/`: gateway Ingress.
- `observability/otel-collector/`: Collector ConfigMap, Deployment, Service,
  and Prometheus ServiceMonitor.
- `namespace.yaml`: the `shoply` namespace.

`k8s/overlays/dev`, `staging`, and `prod` compose the base with per-resource
image and replica patches. The app ConfigMap expects PostgreSQL at `postgres`
and RabbitMQ at `rabbitmq` in the `shoply` namespace. App database credentials
come from the `shoply-secrets` Secret created by the Postgres Helm chart; the
JWT signing key comes from `shoply-secrets`.

Install PostgreSQL, RabbitMQ, and the observability chart first (instructions
below), ensure app images are available, then deploy Shoply:

```sh
kubectl apply -k k8s/overlays/dev
kubectl get pods,services -n shoply
```

Render an overlay without applying it:

```sh
kubectl kustomize k8s/overlays/dev
kubectl kustomize k8s/overlays/staging
kubectl kustomize k8s/overlays/prod
```

Access the gateway locally with:

```sh
kubectl port-forward -n shoply svc/api-gateway 9000:3000
```

The gateway is then available at <http://localhost:9000>. All app Deployments
provide `/health` readiness and liveness probes.

## Helm dependencies

The charts in `helm/postgres` and `helm/rabbitmq` install single-replica
StatefulSets, Services, generated credential Secrets, probes, and persistent
volume claims. The PostgreSQL chart creates the `auth`, `products`, and `orders`
schemas when its data volume is initialized for the first time.

Install them in the `shoply` namespace:

```sh
helm upgrade --install postgres ./helm/postgres \
  --namespace shoply --create-namespace \
  --values ./helm/values/dev/postgres.yaml
helm upgrade --install rabbitmq ./helm/rabbitmq \
  --namespace shoply \
  --values ./helm/values/dev/rabbitmq.yaml
```

The development values use sample passwords and request 1 GiB persistent
volumes. They use the cluster's default StorageClass unless
`persistence.storageClassName` is set. Replace credentials and review storage,
backup, resource, and availability requirements before using these charts
outside a development cluster.

RabbitMQ management UI:

```sh
kubectl port-forward -n shoply svc/rabbitmq 15672:15672
```

Open <http://localhost:15672> and use the credentials in
`helm/values/dev/rabbitmq.yaml`.

## Monitoring and observability

The `helm/observability` umbrella chart installs kube-prometheus-stack
(Prometheus and Grafana), Loki, and Tempo. The OpenTelemetry Collector is
managed by Kustomize in `k8s/base/observability/otel-collector`.

Install the chart before Shoply so the Prometheus Operator `ServiceMonitor` CRD
is installed:

```sh
helm dependency update ./helm/observability
helm upgrade --install monitoring ./helm/observability \
  --namespace monitoring --create-namespace --wait
kubectl apply -k k8s/overlays/dev
```

Apps export OTLP over HTTP to `http://otel-collector:4318`. The Collector
forwards traces to Tempo, logs to Loki, and exposes metrics on port `8889` for
Prometheus scraping. Grafana is provisioned with Prometheus, Loki, and Tempo
datasources.

Open Grafana and retrieve its generated admin password:

```sh
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80
kubectl get secret -n monitoring monitoring-grafana \
  -o jsonpath='{.data.admin-password}' | base64 -d; echo
```

Open <http://localhost:3000> and sign in as `admin`. Generate traffic through
the gateway, then search Tempo for `api-gateway` or `products-service`; inspect
logs in Loki and metrics in Prometheus. For local app processes, set
`OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` and run or port-forward a
Collector there.

The observability values use single replicas and development storage/retention
settings. They are not an HA, backup, or production-security configuration.

## Operations and troubleshooting

```sh
kubectl get pods,services -n shoply
kubectl get pods,services -n monitoring
kubectl rollout status deployment/api-gateway -n shoply
kubectl logs -n shoply deployment/api-gateway --since=10m
kubectl logs -n shoply deployment/otel-collector --since=10m
```

Common issues:

- `ImagePullBackOff`: make sure the requested tag exists in the cluster's image
  store or registry and matches the selected overlay.
- PVC `Pending`: configure a StorageClass in the Postgres/RabbitMQ values or
  provide a default StorageClass in the cluster.
- Missing database schema: Postgres init scripts run only when its data volume
  is first initialized. Create schemas manually in an existing database; a pod
  restart will not rerun initialization.
- No telemetry: verify the OTLP/HTTP endpoint uses port `4318`, the collector
  Service is reachable, and the deployed app image contains current
  instrumentation.
- Port-forward reset or broken pipe: often the local client closed the
  connection. Check pod readiness and app logs if requests consistently fail.

Delete the app manifests with `kubectl delete -k k8s/overlays/dev`. Remove Helm
releases separately with `helm uninstall postgres -n shoply`,
`helm uninstall rabbitmq -n shoply`, and `helm uninstall monitoring -n monitoring`.
StatefulSet PVCs can remain after Helm uninstall; inspect them before deleting,
because deleting a PVC can permanently delete database or broker data.
