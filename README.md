# DevMate v3.0 🚀 - OMNI-SHELL

## A unified developer command-line interface

DevMate is a Bun-based CLI with built-in utilities, external command wrappers and API integrations. The command catalog describes intended interfaces; it does not establish that every provider, operating system or command has been integration-tested.

### Runtime and support boundaries

- Install Bun before running the CLI. Third-party tools must be installed separately and available on PATH; API integrations require the appropriate credentials and network access.
- Current full CI runs on Ubuntu. Other platforms may work, but compatibility depends on the runtime, installed executables and individual commands.
- The web terminal is a demonstration with sample output, not a remote shell.
- Ordinary migrated external wrappers forward literal arguments; explicit `!` shell passthrough intentionally evaluates shell syntax. Remaining legacy wrappers are not assumed shell-safe.
- Interactive command parsing currently splits on whitespace; noninteractive argv preserves argument boundaries. Consult the relevant command implementation before using it with untrusted input.

---

## ⭐ Features

- **Extensive command catalog** covering local utilities and optional third-party integrations
- **50+ Smart Aliases** for common operations
- **Universal Messaging** - Send to Telegram, Discord, Slack, WhatsApp, and more
- **AI/ML Platform Integration** - OpenAI, Claude, Gemini, HuggingFace, Ollama, and 20+ more
- **Google Ecosystem** - GCP, Firebase, Flutter, Vertex AI, Dart
- **GitHub/GitLab CLI wrappers** - Actions, workflows, codespaces, releases
- **Cloud Storage** - Dropbox, OneDrive, Google Drive, S3
- **Serverless Deploy** - Vercel, Netlify, Railway, Supabase, Cloudflare Workers
- **Kubernetes & Edge** - K3s, K3d, MicroK8s, Nomad
- **Remote Development** - Replit, Cursor, Codespaces, Gitpod, Jupyter
- **Mobile Development** - Flutter, React Native, Expo, Capacitor
- **Infrastructure as Code** - Terraform, Pulumi, Ansible, AWS CDK
- **Security & Secrets** - Vault, Doppler, Bitwarden, Age
- **Monitoring** - Prometheus, Grafana, Datadog, New Relic
- **Blockchain & Web3** - Solana, Ethereum, Hardhat, IPFS
- **Data Engineering** - Airflow, DBT, Spark, Snowflake, BigQuery
- **Machine Learning** - PyTorch, TensorFlow, HuggingFace Transformers
- **CI/CD** - Jenkins, CircleCI, GitLab CI, ArgoCD
- **No-Code/Low-Code** - n8n, Zapier, Make, Bubble
- **IoT & Home Automation** - Home Assistant, Node-RED, MQTT
- **Security & Forensics** - Metasploit, Burp Suite, Ghidra, Wireshark
- **Custom Systems** - Commands, Snippets, Bookmarks, Sessions
- **Tab Autocomplete** for supported command names

---

## 🚀 Quick Start

```bash
# Install locked dependencies
bun install --frozen-lockfile

# Run
bun run src/index.ts

# Or install globally
bun link
devmate
```

---

## 📋 All Commands

### 📁 File Operations
```
ls, ll, la, l, lt        # List files with details
cd <dir>                 # Change directory
cat, head, tail, less    # View files
pwd                      # Print working directory
mkdir <dir>              # Create directory
rm <file|dir>           # Remove files/directories
touch <file>            # Create empty file
cp, mv                  # Copy/Move files
ln                       # Create symlinks
tree [dir]              # Directory tree
grep, rg, find, which   # Search tools
```

### 🔴 Git & Version Control
```
git <cmd>                # Run any git command
status, branches, log   # Git status/info
diff, staged            # View changes
commit <msg>            # Commit changes
push, pull              # Sync with remote
checkout <branch>       # Switch branches
git-init, git-clone     # Initialize/clone
git-undo, git-clean    # Undo operations
gh <cmd>                # GitHub CLI
gh-run, gh-workflow    # GitHub Actions
gh-pr, gh-issue        # PRs and Issues
glab <cmd>              # GitLab CLI
```

### 🤖 AI/ML Platforms
```
openai <prompt>          # OpenAI GPT
claude <prompt>          # Anthropic Claude
gemini <prompt>          # Google Gemini
vertex                   # Vertex AI
huggingface <model>     # HuggingFace Hub
hf-inference            # HF Inference API
cohere <prompt>         # Cohere AI
openrouter <prompt>     # OpenRouter.ai
replicate <model>       # Replicate
langchain               # LangChain CLI
flowise                 # Flowise AI
botpress                # Botpress
datarobot              # DataRobot
kimi <prompt>           # Kimi AI (Moonshot)
jules <prompt>          # Jules AI
bedrock <prompt>        # AWS Bedrock
together <prompt>       # Together.ai
perplexity <query>      # Perplexity AI
langgraph               # LangGraph
crewai                  # CrewAI
autogen                 # AutoGen
ask, ai                 # Universal AI ask
opencode-ai             # OpenCode AI Assistant
```

### 🔵 Google Ecosystem
```
gcloud <cmd>             # Google Cloud CLI
vertex                   # Vertex AI
firebase                 # Firebase CLI
flutter <cmd>            # Flutter SDK
dart <cmd>              # Dart language
gemini                   # Gemini AI
google-auth              # Google Auth
gsutil <cmd>            # GCS utilities
google-play             # Google Play
google-apps-script      # GAS Editor
gcp                      # Alias for gcloud
```

### 💬 Messaging & Social
```
telegram <msg>          # Send Telegram message
telegram-file <f>       # Send file
telegram-bot            # Bot commands
discord <msg>           # Discord message
discord-webhook         # Webhook send
discord-bot             # Bot API
discord-channel         # Channel messages
slack <msg>             # Slack message
slack-webhook           # Slack webhook
whatsapp <msg>          # WhatsApp message
whatsapp-send          # WhatsApp Business
messenger               # Facebook Messenger
facebook-post           # Facebook post
twitter-post <txt>      # Twitter/X post
tiktok-post            # TikTok upload
groupme <msg>           # GroupMe bot message (GROUPME_BOT_ID; native HTTPS/JSON)
manychat                # ManyChat bot
imessage                # iMessage (macOS)
sms                     # SMS via email
send <service> <msg>    # Universal sender
msg <svc> <msg>        # Quick send
```

### ⛓️ Blockchain & Web3
```
solana <cmd>             # Solana blockchain
ethers                  # Ethers.js
hardhat                 # Ethereum dev environment
truffle                 # Truffle framework
foundry                 # Foundry
web3js                  # Web3.js
ipfs                    # IPFS
filecoin                # Filecoin
arweave                 # Arweave
alchemy                 # Alchemy API
infura                  # Infura
```

### 📊 Data Engineering
```
airflow                  # Apache Airflow
dbt                      # Data build tool
spark                    # Apache Spark
pyspark                  # PySpark
duckdb                   # DuckDB
polars                   # Polars
dask                     # Dask
presto                   # Presto/Trino
snowflake                # Snowflake
bigquery                 # BigQuery
mlflow                   # MLflow
wandb                    # Weights & Biases
```

### 🧠 Machine Learning
```
pytorch                  # PyTorch
tensorflow              # TensorFlow
keras                    # Keras
sklearn                 # Scikit-learn
jax                      # JAX
onnx                     # ONNX
transformers            # HuggingFace Transformers
diffusers               # Diffusers
xgboost                  # XGBoost
lightgbm                # LightGBM
catboost                # CatBoost
fastai                  # FastAI
ultralytics            # Ultralytics
```

### 🔄 CI/CD Pipelines
```
jenkins                  # Jenkins
circleci                 # CircleCI
travis                   # Travis CI
gitlab-runner            # GitLab CI
drone                   # Drone CI
buildkite               # Buildkite
azure-pipelines         # Azure Pipelines
```

### 🐳 Container Orchestration
```
docker <cmd>             # Docker CLI
podman                   # Podman
containerd               # containerd
crictl                  # CRI ctl
nerdctl                 # Nerdctl
buildah                  # Buildah
skopeo                   # Skopeo
docker-compose          # Compose (dc)
kubectl <cmd>            # Kubernetes
helm <cmd>              # Helm charts
k9s                      # K9s dashboard
istio <cmd>              # Istio
argocd <cmd>            # ArgoCD
flux <cmd>               # Flux CD
```

### 🔀 Service Mesh & Proxies
```
linkerd                  # Linkerd
consul                   # Consul
nomad                    # Nomad
traefik                  # Traefik
envoy                    # Envoy
nginx                    # Nginx
haproxy                 # HAProxy
caddy                    # Caddy
```

### 📨 Messaging Queues
```
rabbitmq                 # RabbitMQ
kafka                    # Apache Kafka
pulsar                   # Apache Pulsar
nats                     # NATS
activemq                 # ActiveMQ
```

### 🔍 Search Engines
```
elasticsearch            # Elasticsearch
meilisearch            # MeiliSearch
typesense              # Typesense
opensearch             # OpenSearch
solr                    # Solr
algolia                # Algolia
```

### 💾 Cache & KV Stores
```
redis                    # Redis
memcached               # Memcached
etcd                    # etcd
consul                   # Consul
dynamodb                # DynamoDB
```

### 🔌 API Gateways & ORMs
```
kong                     # Kong API Gateway
tyk                      # Tyk
graphql                  # GraphQL
apollo                   # Apollo Server
hasura                   # Hasura
prisma                   # Prisma ORM
drizzle                  # Drizzle ORM
knex                     # Knex.js
typeorm                  # TypeORM
```

### 📈 Monitoring & Tracing
```
prometheus              # Prometheus
alertmanager            # AlertManager
thanos                  # Thanos
loki                    # Grafana Loki
grafana                 # Grafana
kibana                  # Kibana
jaeger                  # Jaeger
zipkin                  # Zipkin
tempo                   # Grafana Tempo
datadog <cmd>           # Datadog
newrelic                # New Relic
sentry                  # Sentry
```

### 📝 Logging
```
fluentd                  # Fluentd
fluent-bit               # Fluent Bit
logstash                # Logstash
filebeat                # Filebeat
metricbeat              # Metricbeat
journalbeat             # Journalbeat
```

### 🔐 Identity & Auth
```
vault                    # HashiCorp Vault
keycloak                # Keycloak
okta                     # Okta
auth0                    # Auth0
clerk                    # Clerk
cognito                  # AWS Cognito
supabase-auth           # Supabase Auth
firebase-auth           # Firebase Auth
```

### 🌐 CDN & DNS
```
cloudflare               # Cloudflare
fastly                   # Fastly
cloudfront              # CloudFront
route53                  # Route 53
dnsmasq                  # Dnsmasq
coredns                  # CoreDNS
```

### 🖥️ Virtualization
```
vagrant                  # Vagrant
virtualbox              # VirtualBox
vmware                   # VMware
qemu                     # QEMU
libvirt                  # Libvirt
proxmox                 # Proxmox
```

### 🔍 Code Analysis & Security
```
sonarqube               # SonarQube
codacy                   # Codacy
codeclimate             # Code Climate
snyk                    # Snyk
dependabot              # Dependabot
renovate                # Renovate
trivy                   # Trivy
```

### 🔨 Build Tools
```
make                     # Make
cmake                    # CMake
meson                    # Meson
ninja                    # Ninja
gradle                   # Gradle
maven                    # Maven
bazel                    # Bazel
just                     # Just
task                     # Task (Taskfile)
```

### ⚡ Runtimes & Languages
```
node                     # Node.js
deno                     # Deno
bun                      # Bun
python                   # Python
go                       # Go
java                     # Java
kotlin                   # Kotlin
scala                    # Scala
ruby                     # Ruby
php                      # PHP
rust                     # Rust
zig                      # Zig
nim                      # Nim
julia                    # Julia
r                        # R
```

### ☁️ Serverless & Functions
```
aws-lambda               # AWS Lambda
google-functions         # GCP Functions
azure-functions          # Azure Functions
vercel <cmd>            # Vercel
netlify <cmd>           # Netlify
cloudflare-workers      # CF Workers
flyctl <cmd>            # Fly.io
railway <cmd>           # Railway
render <cmd>            # Render
heroku <cmd>            # Heroku
supabase <cmd>          # Supabase
```

### 🖥️ Remote Dev & Cloud IDE
```
replit <cmd>             # Replit
codespaces               # GitHub Codespaces
gitpod                   # Gitpod
jupyter                  # Jupyter Lab
colab                    # Google Colab
kaggle                   # Kaggle
binder                   # Binder
cursor                   # Cursor IDE
```

### 📱 Mobile & Cross-Platform
```
expo <cmd>               # Expo (React Native)
react-native             # React Native CLI
cordova                  # Cordova
ionic                    # Ionic
capacitor                # Capacitor
flutter <cmd>            # Flutter
flutter-build            # Flutter build
xcode-select             # Xcode tools
adb <cmd>                # Android Debug
fastlane                 # Fastlane
appcenter               # MS App Center
```

### 🍎 Apple Ecosystem
```
shortcuts <name>         # iPhone Shortcuts
apple-script             # Run AppleScript
xcodebuild              # Xcode build
swift <cmd>             # Swift
swiftui                  # SwiftUI
spotlight <query>       # Spotlight search
imessage                 # iMessage
```

### 💻 IDE & Editors
```
code <file>              # VS Code
cursor                   # Cursor IDE
vscodium                 # VSCodium
sublime <file>          # Sublime Text
jetbrains <ide>         # JetBrains IDEs
emacs <file>            # Emacs
helix <file>            # Helix editor
zed <file>              # Zed editor
```

### 📓 Productivity & Notes
```
notion <cmd>             # Notion API
obsidian <note>         # Obsidian vault
typora <cmd>            # Typora
zotero <cmd>            # Zotero
logseq <cmd>            # Logseq
```

### ☁️ Cloud Storage
```
dropbox <cmd>            # Dropbox CLI
onedrive <cmd>          # OneDrive
gdrive                   # Google Drive
box <cmd>                # Box.com
s3 <cmd>                # AWS S3
s3cp <src> <dst>        # S3 copy
s3ls                     # S3 list
rclone                   # Rclone sync
```

### 🎨 Design & Wireframing
```
figma <cmd>              # Figma CLI
miro <cmd>              # Miro boards
excalidraw               # Excalidraw
lucid <cmd>             # Lucidchart
drawio                   # Draw.io
```

### 📐 Diagrams & Mapping
```
plantuml                 # PlantUML
mermaid                  # Mermaid charts
graphviz                 # Graphviz
```

### 📸 Content Creation
```
midjourney <prompt>     # Midjourney (via API)
dalle <prompt>         # DALL-E images
stable-diffusion        # Stable Diffusion
canva <cmd>            # Canva
elevenlabs <text>      # ElevenLabs audio
```

### 🎬 Video & Podcast
```
obs <cmd>               # OBS Studio
davinci <cmd>           # DaVinci Resolve
ffmpeg <cmd>            # FFmpeg
kdenlive                # Kdenlive
audacity                # Audacity
```

### 🧪 Testing & QA
```
cypress <cmd>           # Cypress
playwright <cmd>        # Playwright
puppeteer <cmd>         # Puppeteer
selenium <cmd>          # Selenium
jest <cmd>              # Jest
vitest                   # Vitest
mocha <cmd>             # Mocha
pytest <cmd>           # PyTest
rspec <cmd>             # RSpec
```

### 📦 Package Registries
```
npm <cmd>               # npm
yarn <cmd>              # Yarn
pnpm <cmd>              # pnpm
bun <cmd>              # Bun
pip <cmd>              # PyPI
cargo <cmd>            # crates.io
gem <cmd>              # RubyGems
composer <cmd>          # Packagist
maven <cmd>            # Maven
```

### 🎮 Gaming & Streams
```
steam <cmd>             # Steam CLI
lutris                  # Lutris gaming
obs <cmd>               # OBS Studio
tauri <cmd>            # Tauri apps
```

### 💼 Business & Productivity
```
slack <cmd>             # Slack
teams <cmd>             # MS Teams
zoom <cmd>              # Zoom
airtable <cmd>         # Airtable
hubspot <cmd>          # HubSpot
salesforce <cmd>       # Salesforce
```

### 🎯 Custom Commands & Sessions
```
cmd add <name> <cmd>   # Add custom command
cmd list               # List commands
cmd del <name>         # Delete command
alias add <name> <cmd> # Add alias
session save/load      # Sessions
snippet add/run/del    # Code snippets
bookmark add/cd/del   # Bookmarks
```

### ⚡ Quick Actions
```
ip                      # Show IP address
weather                 # Show weather
qr <text>              # Generate QR code
passgen [n]            # Generate password
timestamp              # Current timestamp
uuid                   # Generate UUID
base64                 # Base64 encode/decode
url-encode             # URL encode
json-format            # Format JSON
```

### 🚀 Modern CLI Tools
```
lazygit               # TUI Git client
lazydocker            # TUI Docker client
btop                  # Modern process viewer
htop                  # Interactive process viewer
glances               # Cross-platform monitoring
eza                   # Modern ls replacement
bat                   # Modern cat replacement
fd                    # Modern find replacement
ripgrep/rg            # Modern grep replacement
fzf                   # Fuzzy finder
zoxide                # Smart cd
starship              # Cross-shell prompt
tldr                  # Simplified man pages
cheat                 # Cheat sheets
delta                 # Git diff viewer
dog                   # DNS client
dust                  # Modern du
duf                   # Modern df
k9s                   # Kubernetes TUI
stern                 # Kubernetes log viewer
kubectx               # Kubernetes context switcher
```

---

## 🔧 Configuration

### Environment Variables

```bash
# AI Platforms
export OPENAI_API_KEY=sk-...
export ANTHROPIC_API_KEY=sk-...
export GEMINI_API_KEY=AI...
export HF_TOKEN=hf_...
export OPENROUTER_API_KEY=...
# Optional model overrides for native chat providers (set supported model IDs)
# export OPENROUTER_MODEL=...
# export KIMI_API_KEY=...
# export KIMI_MODEL=...
# export TOGETHER_API_KEY=...
# export TOGETHER_MODEL=...
# export PERPLEXITY_API_KEY=... # PERPLEXITY_KEY is also accepted
# export PERPLEXITY_MODEL=...

# Messaging
export TELEGRAM_BOT_TOKEN=...
export TELEGRAM_CHAT_ID=...
export DISCORD_WEBHOOK=...
export SLACK_WEBHOOK=...

# Cloud
export GCP_PROJECT=...
export AWS_REGION=us-east-1
export AZURE_SUBSCRIPTION=...

# Security
export VAULT_ADDR=http://localhost:8200
export VAULT_TOKEN=...

# Storage
export RESTIC_REPO=/path/to/repo
export RESTIC_PASSWORD=...
```

---

## 🚀 Zero-Install Options

### Option 1: bunx (Recommended - Fastest)
```bash
# Run directly without installing anything!
bunx devmate
bunx devmate "ls -la"
bunx devmate --help
```

### Option 2: npx (Node.js)
```bash
# Run with npx - auto-downloads if needed
npx devmate
npx devmate "ls -la"
```

### Option 3: Direct Download
```bash
# Download and run instantly
curl -sL https://devmate.dev/run -o devmate
chmod +x devmate
./devmate --help
```

### Option 4: Docker (Any Platform)
```bash
# Run in container - works anywhere!
docker run -it devmate
docker run -it devmate "ls -la"
```

---

## 🛠️ Installation (Traditional)

### Option 1: Quick Install (Recommended)
```bash
# Clone and run install script
git clone https://github.com/devmate-cli/devmate.git
cd devmate
./install.sh
```

### Option 2: Manual Install
```bash
# Clone
git clone https://github.com/devmate-cli/devmate.git
cd devmate

# Install dependencies
bun install

# Build
bun run build

# Link globally
npm link

# Or copy to local bin
mkdir -p ~/.local/bin
cp dist/index.js ~/.local/bin/devmate
export PATH="$HOME/.local/bin:$PATH"
```

### Option 3: Direct Run (No Install)
```bash
bun run dev           # Run in development
bun run src/index.ts  # Run directly
```

### After Installation
```bash
devmate               # Start interactive shell
devmate "ls -la"     # Run single command
devmate --help       # Show help
devmate doctor       # Diagnose issues
 devmate provider-status --json # Offline core AI configuration diagnostic
devmate install      # Check dependencies
```

---

## 📁 Project Structure

```
devmate/
├── src/
│   └── index.ts         # Main CLI (4500+ lines)
├── install-devmate.sh   # Installer
├── ROADMAP.md          # Future plans
├── devmate-tui/        # Go-based TUI
└── README.md           # This file
```

---

## 💡 Usage Examples

```bash
# Send a message
devmate telegram "Hello World"
devmate discord "Deployment complete!"

# AI queries
devmate openai "Explain quantum computing"
devmate claude "Write a Python function"
devmate gemini "What's the weather?"

# Cloud operations
devmate gcloud compute instances list
devmate aws s3 ls
devmate terraform apply

# Kubernetes
devmate k get pods -A
devmate helm install myrelease stable/chart
devmate k9s

# Deploy
devmate vercel deploy
devmate netlify deploy

# Development
devmate new react my-app
devmate cursor .
devmate expo start

# Monitoring
devmate prometheus metrics
devmate grafana dashboards
devmate htop

# Blockchain
devmate hardhat node
devmate ethers deploy

# Data Engineering
devmate dbt run
devmate spark-submit

# ML
devmate pytorch train
devmate transformers download
```

---

## 🎯 Tips

- Use `!cmd` to run raw shell commands
- Tab autocomplete available for all commands
- Up/Down arrow for command history
- Custom commands persist across sessions
- Set env vars in `~/.bashrc` or `~/.zshrc`
- Use `--version` or `-v` to check version
- Use `--help` or `-h` for help

---

## 📊 Rich Output Formatting

DevMate includes powerful output formatting utilities:

```bash
# Tables
table Name,Age,City "John,25,NYC|Jane,30,LA"

# Directory tree
tree src 3

# ASCII charts
chart 10,20,30,40,50 --title "Sales"

# Progress bar
progress 75 100

# JSON formatting
jsonfmt config.json

# Markdown rendering
md README.md
```

---

## 🔧 Git Enhancements

Enhanced Git commands with rich table output:

```bash
git-status          # Rich status with color-coded changes
git-branches       # Branches with upstream tracking
git-log            # Recent commits in table format
```

---

## 🐳 Docker & Kubernetes

Container and K8s management:

```bash
# Docker
docker-ps          # Running containers table
docker-images      # Images table
docker-stop-all    # Stop all containers
docker-rm-all      # Remove all containers

# Kubernetes
k8s-pods           # List pods
k8s-svc            # List services
k8s-nodes          # List nodes
```

---

## 🌐 Smart API Client

Intelligent API client with auto-detection and presets:

```bash
# Auto-detect APIs in project
api-detect

# List service presets
api-services

# Use preset (GitHub, Stripe, OpenAI, etc.)
api-service github /user
api-service stripe /customers

# GraphQL
api-graphql https://api.example.com/graphql "{me{id}}"

# Save favorites
api-fav myapi https://api.example.com/users GET
api-run myapi
```

Supported Services: GitHub, GitLab, Jira, Notion, Stripe, Twilio, SendGrid, Shopify, Linear, OpenAI, Anthropic, Replicate

---

## 🏠 Home Assistant API Inspection

`ha` / `homeassistant-cmd` now use native HTTP rather than placing the `HOMEASSISTANT_TOKEN` in a `curl` subprocess. Set `HOMEASSISTANT_URL` (default `http://localhost:8123`) and `HOMEASSISTANT_TOKEN` (a Home Assistant long-lived access token), then run `ha states`, `ha api/states`, or `ha states/sensor.example`.

- The API path is normalized so `api/states` maps to **one** `/api/states` prefix, not `/api/api/states`.
- Remote endpoints require HTTPS. If your Home Assistant installation is accessible only over plaintext HTTP on a trusted local network, set `HOMEASSISTANT_ALLOW_INSECURE_HTTP=1` explicitly. This sends the access token unencrypted and is **not recommended**.
- Read-only GET requests use validated path segments, bounded responses and timeouts; HTTP errors omit token values and provider response bodies. Successful responses display returned entity state data, which may be private.
- CI tests use loopback mocks and do not validate real Home Assistant instance permissions or API versions.

---

## 📚 Notion and Readwise API Commands

DevMate's `notion`, `notion-page`, `notion-db`, and `readwise` commands use native HTTP without executing shell-built `curl` commands or placing tokens in subprocess arguments.

- Set `NOTION_KEY` and use `notion <page-uuid>` or `notion-page <page-uuid>` to retrieve a page. Use `notion db <database-uuid>` or `notion-db <database-uuid>` to query a legacy database. UUIDs are validated before requests.
- Notion's database-query endpoint is requested using the **2022-06-28 compatibility API version**; newer data-source APIs require a separate migration. This has been tested against local mock endpoints, **not a live Notion integration**.
- Set `READWISE_KEY` and use `readwise` to request the v2 highlights endpoint. Readwise tokens are sent only in HTTP authorization headers.
- Request errors report HTTP statuses but omit API keys, URL tokens and provider response bodies. Successful responses may include your requested account data.

---

## 🔑 Cryptographically Secure Passwords

`passgen` (alias `password`) now generates passwords entirely inside DevMate using Node's cryptographic random bytes. No OpenSSL process, host shell, or `Math.random()` fallback is involved.

```bash
passgen           # 16 characters (default)
password 24       # 24 characters
passgen 64        # 64 characters
```

Passwords contain URL-safe upper/lowercase letters, digits, hyphen and underscore, uniformly sampled from a 64-character alphabet (6 random bits per character). Valid lengths range from **12 to 256 characters**; malformed, weak or oversized lengths are rejected instead of being partially parsed.

These are high-entropy random strings rather than guaranteed mixtures of character classes. For systems requiring a specific password policy, verify the generated string meets that policy. Avoid pasting generated secrets into shell history or issue trackers.
## 🧭 CLI Argument Boundaries

The non-interactive CLI preserves the original argument boundaries supplied by the operating system. For example, a quoted filename or JSON payload containing spaces remains **one argument** when passed to `devmate` from a shell or subprocess. Built-in and custom aliases expand only their command prefix and do not split user-provided argument tokens again.

```bash
devmate download https://example.com/report.txt "report with spaces.txt"
devmate api POST https://example.com/items '{"title":"an item with spaces"}'
```

The interactive DevMate prompt retains its legacy whitespace-based parser; full shell-style quoting within the interactive REPL is **not** implemented by this change. Explicit `!` shell passthrough retains its existing behavior. This distinction is covered by automated tests.

---

## 📥 Secure, Bounded Downloads

`download <https_url> [filename]` now uses native HTTP streaming instead of shell-constructed `curl` arguments. By default, it allows **64 MiB maximum** and a **20-second request timeout**. A download is written into a temporary file in the destination directory and atomically renamed only after a successful transfer. Existing destination files remain unchanged if the request fails or exceeds limits.

- HTTPS is required for remote destinations; plain HTTP is permitted only for loopback development/test hosts. URL-embedded credentials are rejected.
- Up to five HTTP redirects are followed without allowing an HTTPS-to-HTTP downgrade. Redirects must pass the same URL safety checks.
- Binary files are supported and no shell is invoked for URLs or destination filenames.
- Existing destination files are overwritten after a fully successful download, consistent with the prior command's `curl -o` behavior. Use a unique filename to avoid overwrites.
- Errors never display URL tokens, response bodies, or local file paths.

---

## ☁️ Shell-Free Weather and URL Redirect Inspection

- `weather` retrieves a short plain-text summary from `https://wttr.in/?format=3` using bounded native HTTP. It no longer needs a locally installed `curl` binary.
- `short <https_url>` (alias `url-short`) displays the **final URL after redirects**. Despite the historical command name, this is **not a URL-shortening service**. It performs GET requests with a ten-second timeout and up to five redirects. Non-HTTPS remote URLs, URL-embedded credentials, and insecure redirect destinations are rejected. Local loopback HTTP is supported for tests.
- The commands show sanitized failures rather than remote error response bodies. URL inspection may contact the specified website; don't inspect confidential URLs on an untrusted host.

---

## 🔐 Quick Network and Generic Webhook Safety

- `external-ip` and the public address shown by `ip` use an HTTPS JSON lookup with bounded response size and IP address validation. Neither invokes `curl` or prints untrusted response bodies.
- `headers <url>` and `http-headers <url>` use a native HEAD request and display an allowlist of metadata headers. Cookie and redirect-location headers are excluded.
- `webhooks send <url> '{"event":"build","ok":true}'` parses a JSON **object** and sends it directly as a POST without constructing a shell command. Webhook destinations require HTTPS, except loopback HTTP for development. Redirects are rejected and errors omit response bodies and credential-bearing URLs.
- `webhooks listen ...` still runs the explicitly chosen local `webhook-listener` executable with literal arguments. Install it separately before using this subcommand.

These commands report HTTP-level acceptance only. They do not guarantee downstream delivery or processing. Tests use local mock servers without real credentials or outbound webhook delivery.

---

## 🌐 Network Inspection Shortcuts

The `curl-h <url>`/`curl-headers <url>` shortcuts issue **native HTTP HEAD** requests and display the status plus a limited set of non-sensitive response headers (such as content type, cache control, ETag and content length). Cookie and redirect-location headers are intentionally omitted.

The `curl-j <url>`/`curl-json <url>` shortcuts issue native **GET** requests and pretty-print valid JSON, falling back to plain text for successful non-JSON responses. They report HTTP error statuses without printing error response bodies. These shortcuts do not invoke a shell or require a locally installed `curl`/`jq` binary. The generic `api`/`http` commands remain available for custom methods and request bodies.

---

## 💬 WhatsApp Cloud API Messaging

DevMate sends WhatsApp text messages through native HTTP without invoking `curl` or constructing Python shell commands. It requires a configured WhatsApp Cloud API endpoint; the previous automatic `pywhatkit` fallback was removed because it executed message data in a shell and could not provide reliable Cloud API semantics.

Configure `WHATSAPP_API_URL` with the **phone-number endpoint without `/messages`**, e.g. `https://graph.facebook.com/v22.0/PHONE_NUMBER_ID` (use the Graph API version supported by your account), and set `WHATSAPP_TOKEN` to a valid bearer token. HTTPS is required except when explicitly contacting a loopback test server.

```bash
whatsapp-send +18005551234 Hello from DevMate
whatsapp +18005551234 Hello from DevMate
wa -s +18005551234 Hello from DevMate
```

A recipient **international phone number** is required; the previous `whatsapp <message>` form is no longer accepted. Messages are JSON encoded, and token-bearing requests do not use subprocess arguments. A successful command means the API returned a message identifier, **not** that the recipient received or read the message. CI tests use local mock servers and no real messages.

---

## 🤖 Bot API Commands (Discord and Slack)

- `discord-bot users @me` makes a read-only Discord Bot API GET request using `DISCORD_BOT_TOKEN`. Path segments are validated and no shell is invoked.
- `discord-channel 123456789 Hello` posts a JSON message to a Discord channel using `DISCORD_BOT_TOKEN`.
- `slack-bot chat.postMessage Hello` uses `SLACK_BOT_TOKEN`; set `SLACK_CHANNEL` to the target channel ID. Other Slack API methods may require additional fields that this simple text-oriented command does not provide.

Credentials remain in HTTP headers, and the commands reject HTTP failures (as well as Slack responses with `ok: false`) without displaying provider error bodies. API acceptance is not confirmation that a user saw the message.

---

## ✉️ Transactional Email (SendGrid and Mailgun)

The `sgs` / `sendgrid-send` and `mgs` / `mailgun-send` commands use native HTTP rather than putting API tokens or message text in shell commands.

- **SendGrid**: configure `SENDGRID_API_KEY` and `SENDGRID_FROM_EMAIL` (a verified sender address). Usage: `sgs recipient@example.com Subject Message`.
- **Mailgun**: configure `MAILGUN_API_KEY` and `MAILGUN_DOMAIN`. Optionally set `MAILGUN_FROM_EMAIL` and `MAILGUN_REGION=eu` (default `us`). Usage: `mgs recipient@example.com Subject Message`.

These commands report when the provider **accepts** the API request; they do not verify final inbox delivery. Errors omit provider response bodies, API keys, and message content. CI uses local mock servers, not real third-party credentials or emails.

---

## 🗄️ Database Explorer

Query databases directly:

```bash
db postgres "SELECT * FROM users LIMIT 5"
db mysql "SHOW TABLES"
db sqlite "SELECT * FROM users"
```

---

## ☁️ Cloud & Secrets

```bash
# AWS S3
s3-ls              # List buckets
s3-copy local s3://bucket/file

# Environment
env-list           # List all env vars
env-get API_KEY    # Get value
env-set KEY value  # Set value

# Secrets
secret-ls          # List vault secrets
```

---

## 📈 Stats

- **11,100+ Lines** of TypeScript
- **700+ Commands** across all categories
- **740KB** single-file executable
- **Zero-install** ready (bunx, npx, curl)
- **Docker** support for any platform
- **50+ Smart Aliases**
- **20+ Messaging Platforms**
- **20+ AI/ML Providers**
- **30+ Programming Languages**
- **All Major Clouds** supported
- **All Major DevOps Tools** supported
- **Security & Forensics Tools**
- **IoT & Home Automation**

---

## 🤝 Contributing

Open issues or PRs welcome!

## 📄 License

MIT License

---

**DevMate** - Anything. Anywhere. Anytime. 🚀


### Native AI chat transport

The `openrouter`, `kimi`, `together`, and `perplexity` commands use bounded native HTTPS requests with JSON bodies and bearer credentials, not shell curl. Non-2xx responses are reported without printing the response body. Model overrides are optional; the legacy defaults are retained for compatibility but their current availability is not guaranteed. Set a model supported by your provider/account. Requests currently use the shared 15-second timeout, 5 MiB response cap and 2,048-token output limit. Live provider compatibility requires separate credentialed testing.
