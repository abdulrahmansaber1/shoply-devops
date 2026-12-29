# Helm

## Application dependencies

PostgreSQL and RabbitMQ are independent charts with their own StatefulSet,
Service, Secret, persistence, and health checks. The dev values align with the
Shoply ConfigMap and Secret. Install them before the app manifests:

```sh
helm upgrade --install postgres ./helm/postgres \
  --namespace shoply --create-namespace \
  --values ./helm/values/dev/postgres.yaml
helm upgrade --install rabbitmq ./helm/rabbitmq \
  --namespace shoply \
  --values ./helm/values/dev/rabbitmq.yaml
```

Postgres initializes the `auth`, `products`, and `orders` schemas when its data
volume is first created. The sample credentials and single-replica charts are
for development only. Use private credentials and review storage, backup, and
availability requirements before using them outside a local cluster.

RabbitMQ's management UI is available by forwarding its service port:

```sh
kubectl port-forward -n shoply svc/rabbitmq 15672:15672
```

Open <http://localhost:15672> and sign in with the development credentials in
`helm/values/dev/rabbitmq.yaml`.

## Observability

The `observability` chart installs Prometheus, Grafana, Loki, and Tempo. The
OpenTelemetry Collector remains part of the Shoply Kubernetes manifests and
exports traces to Tempo, logs to Loki, and metrics for Prometheus to scrape.

Install the monitoring stack before the Shoply manifests so the
`ServiceMonitor` CRD is available:

```sh
helm dependency update ./helm/observability
helm upgrade --install monitoring ./helm/observability \
  --namespace monitoring --create-namespace --wait
kubectl apply -k k8s/overlays/dev
```

The dev overlay expects the Shoply images to already be available to the
cluster. Configure image names and the JWT secret for your cluster before
deploying outside a local development environment.

Open Grafana:

```sh
kubectl port-forward -n monitoring svc/monitoring-grafana 3000:80
```

Browse to <http://localhost:3000>. The username is `admin`; get the generated
password with:

```sh
kubectl get secret -n monitoring monitoring-grafana \
  -o jsonpath='{.data.admin-password}' | base64 -d; echo
```

Grafana is provisioned with Prometheus, Loki, and Tempo data sources. Explore
Prometheus metrics, Loki logs, and Tempo traces there. For a quick trace test,
send a request through the API gateway and search Tempo for the `api-gateway`
or `products-service` service.

The default chart values use ephemeral storage for local development. Data is
lost if the monitoring pods are recreated; configure persistent storage before
using this stack for durable environments.

Remove the monitoring release with:

```sh
helm uninstall monitoring --namespace monitoring
```
