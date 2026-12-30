# X-Shop — End-to-End DevOps, GitOps & Observability Portfolio Project

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Kubernetes](https://img.shields.io/badge/Kubernetes-K3s_Cluster-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-AWS_IaC-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)
![Ansible](https://img.shields.io/badge/Ansible-Configuration-EE0000?style=for-the-badge&logo=ansible&logoColor=white)
![Jenkins](https://img.shields.io/badge/Jenkins-CI_Pipeline-D24939?style=for-the-badge&logo=jenkins&logoColor=white)
![ArgoCD](https://img.shields.io/badge/ArgoCD-GitOps_CD-EF7B4D?style=for-the-badge&logo=argo&logoColor=white)
![Helm](https://img.shields.io/badge/Helm-Package_Manager-0F1689?style=for-the-badge&logo=helm&logoColor=white)
![Prometheus](https://img.shields.io/badge/Prometheus-Monitoring-E6522C?style=for-the-badge&logo=prometheus&logoColor=white)
![Grafana](https://img.shields.io/badge/Grafana-Dashboards-F46800?style=for-the-badge&logo=grafana&logoColor=white)
![Slack](https://img.shields.io/badge/Slack-Pipeline_Alerts-4A154B?style=for-the-badge&logo=slack&logoColor=white)

---

## Project Overview and Ownership

**X-Shop is exclusively a hands-on DevOps, GitOps, and Observability learning and portfolio project, not a full-stack development project.**

**Initial implementation:** November 2026. **Container optimization:** December 13, 2026. **GitOps (ArgoCD) & Observability (Prometheus/Grafana) architecture update:** December 2026. The e-commerce website serves as a representative 3-tier microservices workload for infrastructure automation, containerization, CI/CD, GitOps delivery, monitoring, and operational troubleshooting.

The application consists of a React/Vite customer storefront, a React/Vite admin dashboard, and a Node.js/Express REST API integrated with MongoDB Atlas and Cloudinary.

### AI-generated application vs. my DevOps contribution

- **Application development:** The entire website application code (frontend, admin dashboard, backend API, and business logic) was generated using AI. I do not claim to have independently developed the website or its business logic.
- **My contribution:** I personally handled the DevOps implementation and operational work: Docker containerization, multi-stage image optimization, registry publishing, Terraform infrastructure provisioning, Ansible K3s cluster configuration, DRY Helm packaging, ArgoCD GitOps delivery (`ApplicationSet`), Traefik ingress routing, Jenkins CI automation, Prometheus/Grafana observability, and operational troubleshooting.

---

## 🏗️ System Architecture & GitOps Lifecycle

The documented design uses a K3s Kubernetes cluster provisioned with Terraform and configured with Ansible (`aws_ec2` dynamic inventory). Replicated application workloads support service availability, while CI and CD are cleanly decoupled across two repositories:
- **Application & CI Repository:** [`x-shop-devops`](https://github.com/GANESHVEERABOINA/x-shop-devops)
- **GitOps Manifests Repository:** [`x-shop-ArgoCD`](https://github.com/GANESHVEERABOINA/x-shop-ArgoCD)

Public application traffic enters through Traefik Ingress on Port 80; MongoDB Atlas and Cloudinary are accessed by the backend API. Jenkins handles continuous integration and Slack notifications, while ArgoCD continuously reconciles the cluster state from Git and `kube-prometheus-stack` provides cluster and workload observability.

<details>
<summary>Detailed architecture flow (Mermaid reference)</summary>

```mermaid
flowchart TB
    subgraph CI["💻 Continuous Integration Pipeline (Jenkins)"]
        SCM["GitHub Clone (x-shop-devops / main)"]
        BUILD["Parallel npm ci & Build (Backend, Frontend, Admin)"]
        DOCKER["Parallel Multi-Stage Docker Builds (v1.BUILD_NUMBER)"]
        DH["Docker Hub Registry (ganeshveeraboina/x-shop)"]
        GITOPS_UPD["Update Helm *-values.yaml Tags in x-shop-ArgoCD"]
        CLEAN["Post-Build Image Cleanup & 🔔 Slack Alerts"]

        SCM --> BUILD --> DOCKER --> DH --> GITOPS_UPD --> CLEAN
    end

    subgraph GITOPS["📦 GitOps Repository (x-shop-ArgoCD)"]
        REPO["argocd/x-shop-argocd.yaml + chart/*-values.yaml + ingress/"]
    end

    subgraph K3S["☁️ Kubernetes Cluster (K3s — Provisioned via Terraform & Ansible)"]
        subgraph ArgoNS["🔄 argocd Namespace"]
            ARGO["ArgoCD + ApplicationSet (Auto-Sync, Prune, Self-Heal)"]
        end

        subgraph DevNS["⚙️ dev Namespace (Workloads & Ingress)"]
            Traefik["🌐 Traefik Ingress Controller (:80)"]
            FE["Frontend Pods (React/Vite + Nginx)"]
            BE["Backend Pods (Node.js/Express API)"]
            AD["Admin Pods (React/Vite + Nginx)"]
            K8sSec["Kubernetes Secret (Runtime Env Config)"]
        end

        subgraph MonNS["📊 monitoring Namespace"]
            PROM["Prometheus + Alertmanager + Node Exporter"]
            GRAF["Grafana Dashboards"]
        end

        ARGO -->|"Reconciles Helm Chart & Ingress"| DevNS
        K8sSec -->|"Injected into"| BE
        PROM -->|"Scrapes Cluster & Pod Metrics"| DevNS
        PROM --> GRAF
    end

    subgraph External["🌐 External Cloud Services"]
        MONGO[("MongoDB Atlas Database")]
        CLOUDINARY[("Cloudinary Media CDN")]
    end

    GITOPS_UPD -->|"Git Commit & Push (PAT)"| REPO
    REPO -.->|"Polled / Synced by"| ARGO
    BE -->|"Database Queries"| MONGO
    BE -->|"Media Uploads & CDN"| CLOUDINARY
    Traefik -->|"Path /"| FE
    Traefik -->|"Path /admin"| AD
    Traefik -->|"Path /api"| BE
```

</details>

---

## 🔄 GitOps Continuous Delivery (ArgoCD + Shared DRY Helm Chart)

Instead of pushing Helm releases directly from Jenkins (which requires storing cluster `kubeconfig` credentials in CI and offers no drift detection), delivery is fully pull-based via **ArgoCD**:

1. **Two-Repository Separation:**
   - `x-shop-devops` holds application source code, Dockerfiles, Terraform, Ansible, and `ci-cd/Jenkinsfile`.
   - `x-shop-ArgoCD` holds the declarative Kubernetes/Helm state (`argocd/`, `chart/`, `ingress/`). Separating repos prevents infinite CI build loops and maintains a clean deployment audit trail.
2. **DRY Helm Chart + ArgoCD `ApplicationSet`:**
   - A single reusable Helm chart (`chart/`) is paired with an ArgoCD `ApplicationSet` (List Generator) to deploy `admin`, `backend`, and `frontend` using their respective `*-values.yaml` files into the `dev` namespace.
   - A companion ArgoCD `Application` manages the Traefik `ingress/` manifests.
3. **Automated Sync, Prune & Self-Healing:**
   - Configured with `automated.prune: true`, `automated.selfHeal: true`, and `CreateNamespace=true`.
   - If any manual configuration drift occurs in the cluster (e.g., someone scales down a deployment), ArgoCD automatically reverts it to match Git.
4. **Zero Cluster Credentials in CI & Runtime Secrets:**
   - Jenkins never accesses the K3s API server. It only pushes immutable versioned Docker tags (`v1.<BUILD_NUMBER>`) and updates `chart/*-values.yaml` in `x-shop-ArgoCD`.
   - Application runtime variables (`PORT`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MONGODB_URI`, `CLOUDINARY_*`, `STRIPE_SECRET_KEY`, `RAZORPAY_*`) are kept out of Git via strict `.gitignore` rules and injected at runtime via native Kubernetes Secrets in the `dev` namespace.

---

## 📊 Observability & Monitoring (`kube-prometheus-stack`)

Cluster and application telemetry is deployed in the `monitoring` namespace using the official `prometheus-community/kube-prometheus-stack` Helm chart:

- **Prometheus & Node Exporter:** Scrapes node-level CPU, memory, disk, network, and Kubernetes pod/container metrics via `kube-state-metrics`.
- **Grafana:** Visualizes real-time cluster health, node utilization, and `dev` namespace pod performance through pre-configured Kubernetes compute dashboards.
- **K3s-Specific Tuning:** Because K3s packages control-plane components differently from standard kubeadm clusters, `kubeEtcd`, `kubeControllerManager`, `kubeScheduler`, and `kubeProxy` scrape targets are explicitly disabled during Helm installation to eliminate false-positive target-down alerts.

---

## 🌐 Unified Ingress & Single-Port Access Architecture

Rather than opening scattered NodePorts (such as `30003`) across EC2 security groups, the application is fronted by **Traefik Ingress** on standard HTTP **Port 80**:

| Route | Destination Service | Description | Port | Status |
| :--- | :--- | :--- | :---: | :---: |
| `http://<Node_IP>/` | `frontend-svc:80` | Customer-facing React Storefront | **80** | `200 OK` |
| `http://<Node_IP>/admin` | `admin-svc:80` | Store Administration Dashboard | **80** | `200 OK` |
| `http://<Node_IP>/api` | `backend-svc:80` | REST API Endpoints | **80** | `200 OK` |

### Key Ingress & Microservice Routing Fixes:
1. **IngressClass Alignment:** Configured `ingressClassName: traefik` in Ingress manifests to natively bind to K3s's built-in Traefik load balancer.
2. **Admin SPA Subpath Routing:** Resolved Vite base path `/admin/` asset lookup loops by introducing an internal Nginx symlink (`/usr/share/nginx/html/admin`) and a Kubernetes `postStart` lifecycle hook, preventing internal 500 redirection cycles.
3. **Dynamic Client Reverse-Proxying:** Updated `backendUrl` in both `frontend` and `admin` to relative paths (`""` / `"/api"`), seamlessly proxying API requests through Port 80 without firewall barriers or CORS conflicts.

---

## 🛠️ Infrastructure & DevOps Toolchain

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Cloud Provider** | AWS (Amazon Web Services) | EC2 Ubuntu Nodes for K3s cluster hosting |
| **Infrastructure as Code** | Terraform (`>= 1.5`) | Declarative provisioning of EC2 instances and Security Groups |
| **Configuration Management** | Ansible | Dynamic AWS EC2 inventory (`aws_ec2`) and automated K3s cluster setup |
| **Container Orchestration** | K3s (Lightweight Kubernetes) | Kubernetes cluster with Flannel CNI and Traefik Ingress |
| **Package Management** | Helm 3 | Reusable DRY Helm chart for `frontend`, `backend`, and `admin` |
| **CI Automation** | Jenkins Declarative Pipeline | Parallel builds, Dockerization, Docker Hub push, GitOps repo update, image cleanup |
| **GitOps / CD** | ArgoCD | Pull-based continuous delivery (`ApplicationSet`, Auto-Sync, Prune, Self-Heal) |
| **Monitoring & Observability** | Prometheus, Grafana, Alertmanager | Cluster, node, and pod metrics collection and dashboard visualization |
| **Containerization** | Docker, Alpine Linux, Unprivileged NGINX, Node.js 22 | Multi-stage builds, image optimization, non-root execution, production runtime isolation |
| **Collaboration & Alerting** | Slack Webhooks | Instant build success/failure notifications with direct console log links |
| **Database & Media Storage** | MongoDB Atlas & Cloudinary | Fully managed cloud NoSQL database and media asset CDN |

### Updated Docker image sizes (December 13, 2026)

The following measurements are from the latest local `docker images` output. Disk usage and content size are different metrics.

| Service | Image tag | Image ID (short) | Disk usage | Content size |
| :--- | :--- | :--- | ---: | ---: |
| Frontend | `frontend-v0.1` | `134f76d1d7bb` | 121 MB | 35.8 MB |
| Backend | `backend-v0.1` | `dea46ad6f2bd` | 289 MB | 68 MB |
| Admin | `admin-v0.1` | `b7a70e5aea81` | 120 MB | 35.5 MB |
| **Total (sum of reported values)** | | | **530 MB** | **139.3 MB** |

The prior README recorded a v0 baseline of 644 MB combined image disk usage (frontend 129 MB, backend 412 MB, admin 103 MB). Compared with the latest reported sum of 530 MB, that is a 114 MB (17.7%) reduction, assuming comparable measurement methods. Shared layers mean this sum is not necessarily the actual unique disk consumption. The backend changed from 412 MB to 289 MB (29.9% lower reported disk usage).

---

## 🚀 Future Implementation Roadmap (Phase 2: Enterprise Cloud & Platform Scaling)

To evolve this architecture into an enterprise-grade cloud environment, the following infrastructure, scaling, and platform upgrades are planned:

### 1. ☁️ AWS Cloud & Network Hardening
- [ ] **Custom AWS Multi-AZ VPC:** Migrate from default VPC to a custom VPC architecture with **Public Subnets** (for Internet Gateway, NAT Gateway, Bastion Host, and Load Balancers) and **Private Subnets** (strictly isolating K3s Master and Worker nodes).
- [ ] **AWS Application Load Balancer (ALB) & SSL/TLS:** Integrate AWS ALB with **Cert-Manager** and **Let's Encrypt** (or AWS ACM) to enforce end-to-end HTTPS (`TLS 1.3`) termination.
- [ ] **Autoscaling (HPA & Cluster Autoscaler):** Implement Kubernetes Metrics Server with **Horizontal Pod Autoscaling (HPA)** based on CPU/Memory thresholds and AWS Auto Scaling Groups (ASG) for dynamic node provisioning.

### 2. 📈 Observability & GitOps Expansion
- [ ] **Centralized Logging (Loki + Promtail):** Aggregate container logs across all K3s nodes into Grafana alongside Prometheus metrics.
- [ ] **Multi-Environment GitOps Promotion:** Extend the ArgoCD `ApplicationSet` to manage isolated `dev`, `staging`, and `prod` namespaces with PR-based promotion workflows.
- [ ] **Automated Alert Routing:** Configure Prometheus Alertmanager rules to route pod crash-loop and high-CPU alerts directly to Slack.

---

## 📂 Repository Structure

### 1. Application, Infrastructure & CI (`x-shop-devops`)
```text
x-shop-devops/
├── admin/                                  # React Admin Panel (Vite + TailwindCSS)
│   ├── Dockerfile                          # Multi-stage production build with Nginx
│   └── nginx.conf                          # Custom SPA routing configuration
├── backend/                                # Node.js / Express REST API
│   ├── config/                             # MongoDB & Cloudinary connectors
│   ├── controllers/                        # Business logic (User, Product, Cart, Order)
│   └── Dockerfile                          # Node.js production image
├── frontend/                               # React Customer Storefront (Vite + TailwindCSS)
│   ├── Dockerfile                          # Production Nginx container configuration
│   └── nginx.conf                          # SPA fallback configuration
├── infra-configure/
│   ├── terraform/                          # Terraform IaC files (main.tf, variables.tf, provider.tf, output.tf)
│   └── ansible/                            # Dynamic AWS EC2 inventory & K3s setup
│       ├── aws_servers.aws_ec2.yml         # AWS EC2 dynamic inventory plugin config
│       └── playbooks/setup_k3s.yml         # Automated K3s cluster bootstrap playbook
├── ci-cd/
│   └── Jenkinsfile                         # Declarative CI Pipeline (Parallel Build, Dockerize, Push, GitOps update, Slack)
├── docs/                                   # Architecture docs, API reference, and screenshots
├── .gitignore                              # Strict exclusions for secrets, node_modules, kubeconfigs, tfstate
└── README.md                               # Project Architecture & Operations Documentation
```

### 2. GitOps Deployment Manifests (`x-shop-ArgoCD`)
```text
x-shop-ArgoCD/
├── argocd/
│   └── x-shop-argocd.yaml                  # ArgoCD ApplicationSet (admin, backend, frontend) & Ingress Application
├── chart/
│   ├── Chart.yaml                          # Shared DRY Helm chart metadata
│   ├── templates/                          # Kubernetes Deployment & Service templates
│   ├── admin-values.yaml                   # Admin service values & image tag
│   ├── backend-values.yaml                 # Backend service values & image tag
│   └── frontend-values.yaml                # Frontend service values & image tag
└── ingress/
    └── ingress.yaml                        # Traefik Ingress routing rules (/, /admin, /api)
```

---

## ⚡ Deployment & Operations Guide

### Step 1: Provision Cloud Infrastructure with Terraform
```bash
cd infra-configure/terraform
terraform init
terraform plan
terraform apply
```

### Step 2: Configure K3s Cluster via Ansible
```bash
cd ../ansible
ansible-playbook -i aws_servers.aws_ec2.yml playbooks/setup_k3s.yml
```

### Step 3: Bootstrap ArgoCD & Monitoring (`kube-prometheus-stack`) via Helm
```bash
# Add Helm repositories
helm repo add argo https://argoproj.github.io/argo-helm
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update

# Install ArgoCD (includes ApplicationSet controller)
helm upgrade --install argocd argo/argo-cd \
  --namespace argocd --create-namespace

# Install Prometheus & Grafana (tuned for K3s)
helm upgrade --install monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring --create-namespace \
  --set kubeEtcd.enabled=false \
  --set kubeControllerManager.enabled=false \
  --set kubeScheduler.enabled=false \
  --set kubeProxy.enabled=false
```

### Step 4: Connect X-Shop Applications to ArgoCD
```bash
git clone https://github.com/GANESHVEERABOINA/x-shop-ArgoCD.git
cd x-shop-ArgoCD

# Apply ArgoCD ApplicationSet & Ingress Application
kubectl apply -f argocd/x-shop-argocd.yaml

# Verify ArgoCD sync & running pods
kubectl get applications -n argocd
kubectl get pods,svc,ingress -n dev
```

### Step 5: Configure Jenkins CI Pipeline
Add the following credentials in **Manage Jenkins → Credentials**:
- `Docker_Login` (`Username with password`): Docker Hub username & Personal Access Token.
- `github_pat` (`Username with password`): GitHub username & PAT with write access to `x-shop-ArgoCD`.
- `slack_notifier` (`Secret text`): Slack Incoming Webhook URL.

Create a **Pipeline** job pointing to `https://github.com/GANESHVEERABOINA/x-shop-devops.git` (`main` branch, Script Path: `ci-cd/Jenkinsfile`) and trigger a build.

### Step 6: Access the Live Application & Dashboards
- 🛍️ **Storefront:** `http://<NODE_IP>/`
- ⚙️ **Admin Panel:** `http://<NODE_IP>/admin`
- 🔌 **API Health:** `http://<NODE_IP>/api/product/list`
- 🔄 **ArgoCD UI:** `kubectl port-forward svc/argocd-server -n argocd 8080:443` → `https://localhost:8080`
- 📊 **Grafana UI:** `kubectl port-forward svc/monitoring-grafana -n monitoring 3000:80` → `http://localhost:3000`

---

## 👨‍💻 Author & DevOps Practitioner

**Ganesh Veeraboina**
- **Project role:** DevOps, GitOps & Observability implementation (hands-on portfolio project)
- **Core Competencies:** Cloud Infrastructure Automation (AWS, Terraform, Ansible), Kubernetes/K3s Architecture, Helm Packaging, Jenkins CI Pipelines, GitOps Continuous Delivery (ArgoCD), Observability (Prometheus & Grafana), and Slack Pipeline Alerting.

---

## License

The original DevOps, GitOps, and Observability contributions and associated documentation are licensed under the [MIT License](LICENSE).

Copyright (c) 2026 Ganesh Veeraboina.

The AI-generated application is used as a demonstration workload. This license applies only to material for which the project owner has the necessary licensing rights. Third-party code, dependencies, assets and existing notices remain subject to their respective license terms. The AI-generated application has not been independently audited for third-party licensing compliance.