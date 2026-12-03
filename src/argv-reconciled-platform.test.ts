import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { externalInvocation } from "./external-command";

// Reconciled from PR #125
{
const prefixes = ["eslint","prettier","tsc","biome","ruff check","mypy","pylint","sonar-scanner","sonarlint","codacy","codeclimate"];
test("Static analysis and code formatting forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #126
{
const prefixes = ["jest","vitest","pytest","mocha","playwright","cypress","puppeteer","selenium","rspec"];
test("Test and browser automation forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #127
{
const prefixes = ["spark-submit","airflow","dbt","dbt-core","spark","pyspark","flink","prefect","dagster","meltano","hive","pig","sqoop","flume-ng","nifi"];
test("Data pipeline orchestration forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #128
{
const prefixes = ["presto","trino","snowsql","bq","redshift","clickhouse","clickhouse-client","polars","dask","fink"];
test("Warehouse and analytics clients forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #129
{
const prefixes = ["mlflow","wandb","comet","tensorboard","aim","neptune","clearml","guild","dvc","kaggle","jupyter lab"];
test("ML experimentation and tracking forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #130
{
const prefixes = ["torch","tensorflow","keras","sklearn","jax","mxnet","onnx","torchvision","transformers-cli","diffusers","accelerate","peft","triton","xgboost","lightgbm","catboost","fastai","ultralytics","detectron2","mmdet","timm","albumentations","torchmetrics","ignite","lightning","python -m torch","python -m tensorflow"];
test("ML training toolchains forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #132
{
const prefixes = ["kibana","loki","tempo","jaeger","otel","fluentd","fluent-bit","logstash","filebeat","metricbeat","packetbeat","journalbeat","syslog","rsyslogd","zipkin","signoz","honeycomb","lightstep"];
test("Logging and tracing forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #133
{
const prefixes = ["drone","circleci","travis","jenkins","gitlab-runner","bitbucket-pipes","buildkite","azure-pipelines","semaphore","woodpecker","tkn","dependabot","renovate"];
test("Continuous integration and delivery forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #134
{
const prefixes = ["rabbitmqctl","kafka","kafka-topics","pulsar","nats","activemq","zmq","mosquitto"];
test("Event streaming and message brokers forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #135
{
const prefixes = ["systemctl","journalctl","nomad","consul","etcd","pm2","forever","portainer","rancher"];
test("System service and workload management forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #136
{
const prefixes = ["nginx","haproxy","traefik","caddy","envoy","apache2","lighttpd","varnishd","kong","tyk","apigee"];
test("Web servers and reverse proxies forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}

// Reconciled from PR #137
{
const prefixes = ["restic","rclone","borg","duplicati","longhorn","rook","gsutil","tar"];
test("Backup and storage operations forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
}
