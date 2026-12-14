# X-Shop — End-to-End DevOps & DevSecOps Portfolio Project

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
![Kubernetes](https://img.shields.io/badge/Kubernetes-K3s_Cluster-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-AWS_IaC-7B42BC?style=for-the-badge&logo=terraform&logoColor=white)
![Ansible](https://img.shields.io/badge/Ansible-Configuration-EE0000?style=for-the-badge&logo=ansible&logoColor=white)
![Jenkins](https://img.shields.io/badge/Jenkins-CI%2FCD_Pipeline-D24939?style=for-the-badge&logo=jenkins&logoColor=white)
![Helm](https://img.shields.io/badge/Helm-Package_Manager-0F1689?style=for-the-badge&logo=helm&logoColor=white)
![HashiCorp Vault](https://img.shields.io/badge/Vault-Secrets_Management-000000?style=for-the-badge&logo=vault&logoColor=white)
![Slack](https://img.shields.io/badge/Slack-Pipeline_Alerts-4A154B?style=for-the-badge&logo=slack&logoColor=white)
![Security](https://img.shields.io/badge/DevSecOps-Gitleaks_|_SonarQube_|_Trivy_|_ESO-2EA44F?style=for-the-badge&logo=security&logoColor=white)

---

## Project Overview and Ownership

**X-Shop is exclusively a hands-on DevOps and DevSecOps learning and portfolio project, not a full-stack development project.**

**Project implementation:** November 2026. **Container optimization and scan update:** December 13, 2026. The e-commerce website serves as a representative application workload for infrastructure automation, containerization, CI/CD, security scanning, deployment and operational troubleshooting.

The application consists of a React/Vite customer storefront, a React/Vite admin dashboard and a Node.js/Express REST API integrated with MongoDB Atlas and Cloudinary.

### AI-generated application vs. my DevOps contribution

- **Application development:** The entire website application code (frontend, admin dashboard, backend API and business logic) was generated using AI. I do not claim to have independently developed the website or its business logic.
- **My contribution:** I personally handled the DevOps implementation and operational work: Docker containerization, image optimization, vulnerability scanning, registry publishing, infrastructure provisioning, cluster configuration, Helm packaging, Kubernetes deployments, ingress, CI/CD, secrets integration and troubleshooting.
- The earlier project documentation notes AI assistance with the Vault/ESO architecture; the application development and hands-on operational responsibilities remain distinct.

The following architecture and operational procedures retain the previously documented infrastructure setup. The latest evidence dated December 13, 2026 demonstrates container image sizes, Trivy scans and registry push activity; it is not a new verification of all infrastructure or CI/CD components.

---

## 🏗️ System Architecture & DevSecOps Lifecycle

The documented design uses a single K3s control plane and two workers. Replicated application workloads support availability, but this is not a highly available Kubernetes control plane.

[![X-Shop DevOps and DevSecOps Architecture](docs/x_shop_devsecops_architecture_overview.png)](docs/x_shop_devsecops_architecture_overview.png)

The architecture illustration summarizes the documented November 2026 implementation. Public application traffic enters through Traefik; MongoDB Atlas and Cloudinary are accessed by the backend API. Slack notifications are handled by the Jenkins pipeline, and Terraform and Ansible provision and configure the infrastructure.

<details>
<summary>Detailed architecture flow (Mermaid reference)</summary>

```mermaid
flowchart TB
    subgraph CI_CD["💻 DevSecOps Automation & CI/CD Pipeline (Jenkins)"]
        SCM["GitHub SCM Trigger"]
        GL["Gitleaks (Commit-Time Secret Scan)"]
        SQ["SonarQube (Static Code Analysis / SAST)"]
        BUILD["Test & Multi-Stage Docker Builds"]
        TRIVY["Trivy (Container CVE Assessment)"]
        DH["Docker Hub Registry (Versioned Tags)"]
        HELM["Helm 3 Deployer"]
        SLACK["🔔 Slack Webhook Notifications (Success/Fail)"]

        SCM --> GL --> SQ --> BUILD --> TRIVY --> DH --> HELM --> SLACK
    end

    subgraph AWS["☁️ AWS Cloud Infrastructure (K3s Kubernetes Cluster)"]
        subgraph MasterNode["🖥️ K3s Control Plane (Master Node)"]
            K8sAPI["K3s API Server (:6443)"]
            Taint["Taint: CriticalAddonsOnly=true:NoSchedule"]
            Vault["🔒 HashiCorp Vault (v1.14+)"]
            ESO["🔑 External Secrets Operator (ESO)"]
        end

        subgraph WorkerNodes["⚙️ K3s Worker Nodes (2x EC2 Nodes)"]
            Traefik["🌐 Traefik Ingress Controller (:80)"]
            
            subgraph Workloads["Scalable Workloads (20 Pods Total)"]
                FE["8x Frontend Pods (Customer Storefront)"]
                BE["8x Backend Pods (Node.js/Express API)"]
                AD["4x Admin Pods (Admin Management Panel)"]
            end
            
            K8sSec["Kubernetes Secret (backend-secret)"]
        end

        K8sAPI --> Traefik
        Vault -.->|"Syncs KV-v2 Secrets"| ESO
        ESO -->|"Generates at Runtime"| K8sSec
        K8sSec -->|"envFrom Injected"| BE
    end

    subgraph External["🌐 External Cloud Services"]
        MONGO[("MongoDB Atlas Database")]
        CLOUDINARY[("Cloudinary Media CDN")]
    end

    HELM -->|"Deploys Charts via Kubeconfig"| K8sAPI
    BE -->|"Database Queries"| MONGO
    BE -->|"Media Uploads & CDN"| CLOUDINARY
    Traefik -->|"Path /"| FE
    Traefik -->|"Path /admin"| AD
    Traefik -->|"Path /api"| BE
```

</details>

---

## 🛡️ Shift-Left Security & Engineering Responsibilities (Dev vs. DevOps)

Security and quality assurance are distributed logically across application and operational workflows. The application-development responsibilities shown below refer to the AI-generated application layer, not a separate development team.

```mermaid
flowchart LR
    subgraph DevTeam["👨‍💻 Development Responsibilities"]
        D1["Source Code Logic"]
        D2["SonarQube SAST Remediation"]
        D3["App Bug & Code Smell Fixes"]
    end

    subgraph DevOpsTeam["🛠️ DevOps & Cloud Security Responsibilities"]
        O1["Gitleaks Secret Prevention (.gitignore / hooks)"]
        O2["Trivy Container & OS CVE Scans"]
        O3["DevOps Configs (Dockerfiles, Helm, K8s, Nginx)"]
        O4["HashiCorp Vault & Zero-Trust Secrets Lifecycle"]
        O5["Real-time Slack Pipeline Alerting"]
    end
```

| Security / Ops Tool | Stage | Role & Responsibility |
| :--- | :--- | :--- |
| **Gitleaks** | Pre-Commit / Build-Time | **DevOps:** Scans source control for potential secrets. `.gitignore` helps exclude untracked sensitive files; `.gitleaksignore` suppresses selected findings and is not itself a preventive control. |
| **SonarQube** | Code Analysis (SAST) | **Development Team:** Analyzes JavaScript, React, and Node.js code for code smells, bugs, duplicate code, and security hotspots. Dev fixes application logic; DevOps configures quality gates. |
| **Trivy** | Vulnerability Assessment | **DevOps Team:** Container image scanning and vulnerability remediation through Alpine OS package upgrades, secure base images, and non-root runtime configurations. |
| **HashiCorp Vault + ESO** | Runtime Secrets Injection | **DevOps Team:** Centralized secrets vault outside Git. External Secrets Operator reconciles external values into native Kubernetes Secrets; RBAC and encryption at rest still require configuration. |
| **Slack Webhooks** | Pipeline Post-Actions | **DevOps Team:** Automated alerts sent to dedicated Slack channels on pipeline completion, reporting build status, commit IDs, and direct console log links. |

### Trivy image vulnerability assessment (December 13, 2026)

Registry: [Docker Hub — ganeshveeraboina/x-shop](https://hub.docker.com/r/ganeshveeraboina/x-shop)

| Service | Image tag | Detected Alpine version | Latest observed vulnerability findings |
| :--- | :--- | :--- | :--- |
| Frontend | `frontend-v0.1` | 3.24.2 | 0 OS vulnerabilities |
| Admin | `admin-v0.1` | 3.24.2 | 0 OS vulnerabilities |
| Backend | `backend-v0.1` | 3.25.0 | 0 OS vulnerabilities; 0 findings in visible Node.js package rows |

Previously documented scans reported 16 findings each for frontend and admin, and 250 OS findings followed by 46 Node.js findings for backend. Scan categories and base versions differ; a like-for-like comparison is needed for a meaningful backend reduction percentage.

**Evidence limitations:** The backend screenshots do not include every package row, so a complete backend vulnerability total is not claimed. Trivy warned that Alpine 3.25 was not on its EOL list; verify lifecycle and vulnerability database coverage. Frontend and admin runtime images contained no detected language-specific package files, so their OS scan results do not establish source JavaScript dependency security. Secret scanning was enabled, but the displayed Secrets cells show `-` (not scanned for those targets). Zero findings do not guarantee a secure image.

```bash
trivy image ganeshveeraboina/x-shop:frontend-v0.1
trivy image ganeshveeraboina/x-shop:backend-v0.1
trivy image ganeshveeraboina/x-shop:admin-v0.1
```

The screenshots confirm a completed admin image push and frontend push activity; they do not show a completed frontend push or backend push. All three image tags are present locally.

---

## 🔒 Enterprise Secrets Management: HashiCorp Vault & External Secrets Operator (ESO)

To centralize secrets management and reduce the risk of credential leakage in source control:

1. **HashiCorp Vault Deployment:**
   - Installed inside the K3s cluster under the dedicated `vault` namespace.
   - Configured with tolerations to safely run alongside the master control plane without consuming worker compute capacity.
2. **External Secrets Operator (ESO):**
   - Deployed with custom CRDs (`SecretStore` and `ExternalSecret` on `apiVersion: external-secrets.io/v1`).
   - Watches Vault KV-v2 path `secret/data/x-shop/backend` and automatically reconciles secrets into the native Kubernetes Secret `backend-secret`.
3. **Zero Plaintext Secrets in Git:**
   - Removed plaintext `secrets.yml` files from the documented deployment workflow.
   - Previously documented Git history cleanup using `git-filter-repo`; exposed credentials must also be rotated, since history rewriting does not revoke them.
   - Git exclusions and Gitleaks scanning to reduce the risk of future accidental commits.
4. **11 application configuration variables documented for Vault:**
   - `PORT`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MONGODB_URI`
   - `CLOUDINARY_API_KEY`, `CLOUDINARY_SECRET_KEY`, `CLOUDINARY_NAME`
   - `STRIPE_SECRET_KEY`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`

---

## 🌐 Unified Ingress & Single-Port Access Architecture

Rather than opening scattered NodePorts (such as `30003`) across EC2 security groups, the application is fronted by **Traefik Ingress** on standard HTTP **Port 80**:

| Route | Destination Service | Description | Port | Status |
| :--- | :--- | :--- | :---: | :---: |
| `http://<Node_IP>/` | `frontend-service:80` | Customer-facing React Storefront | **80** | `200 OK` |
| `http://<Node_IP>/admin` | `admin-service:80` | Store Administration Dashboard | **80** | `200 OK` |
| `http://<Node_IP>/api` | `backend-service:80` | REST API Endpoints | **80** | `200 OK` |

### Key Ingress & Microservice Routing Fixes:
1. **IngressClass Alignment:** Configured `ingressClassName: traefik` in Helm templates to natively bind to K3s's built-in Traefik load balancer.
2. **Admin SPA Subpath Routing:** Resolved Vite base path `/admin/` asset lookup loops by introducing an internal Nginx symlink (`/usr/share/nginx/html/admin`) and a Kubernetes `postStart` lifecycle hook, preventing internal 500 redirection cycles.
3. **Dynamic Client Reverse-Proxying:** Updated `backendUrl` in both `frontend` and `admin` to relative paths (`""`), seamlessly proxying API requests through Port 80 without firewall barriers or CORS conflicts.

---

## 🛠️ Infrastructure & DevSecOps Toolchain

| Category | Technology | Purpose |
| :--- | :--- | :--- |
| **Cloud Provider** | AWS (Amazon Web Services) | 3x EC2 Ubuntu Nodes (`1 Master + 2 Workers`) |
| **Infrastructure as Code** | Terraform (`>= 1.5`) | Declarative provisioning of EC2 instances and Security Groups |
| **Configuration Management**| Ansible | Dynamic AWS inventory discovery, cluster setup, Vault/ESO automation |
| **Container Orchestration** | K3s (Lightweight Kubernetes) | Multi-node cluster with Flannel CNI and Traefik Ingress |
| **Package Management** | Helm 3 | Templated charts for `frontend`, `backend`, `admin`, and `ingress` |
| **CI/CD Automation** | Jenkins Declarative Pipeline | End-to-end automated build, test, scan, and deploy pipeline |
| **Code Quality & Security** | SonarQube | Static Application Security Testing (SAST) & code smell detection |
| **Vulnerability Scanning** | Trivy & Gitleaks | Container image CVE scans and repository secret scanning |
| **Containerization** | Docker, Alpine Linux, Unprivileged NGINX, Node.js 22 | Multi-stage builds, image optimization, non-root execution, OS security patching and production runtime isolation |
| **Secrets Management** | HashiCorp Vault + ESO | Centralized external secret storage and Kubernetes Secret synchronization |
| **Collaboration & Alerting**| Slack Webhooks | Instant build/deploy notifications and error log routing |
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

The operational workflow is to build, tag, scan, review findings and then publish versioned images. Retain complete scan evidence and verify image digests before deployment.

---

## 🚀 Future Implementation Roadmap (Phase 2: Enterprise Cloud & Advanced DevSecOps)

To evolve this architecture into an enterprise-grade cloud environment, the following infrastructure, scaling, and advanced security tooling upgrades are planned:

### 1. ☁️ AWS Cloud & Network Hardening
- [ ] **Custom AWS Multi-AZ VPC:** Migrate from default VPC to a custom VPC architecture with **Public Subnets** (for Internet Gateway, NAT Gateway, Bastion Host, and Load Balancers) and **Private Subnets** (strictly isolating K3s Master and Worker nodes).
- [ ] **AWS Application Load Balancer (ALB) & SSL/TLS:** Integrate AWS ALB with **Cert-Manager** and **Let's Encrypt** (or AWS ACM) to enforce end-to-end HTTPS (`TLS 1.3`) termination.
- [ ] **Autoscaling (HPA & Cluster Autoscaler):** Implement Kubernetes Metrics Server with **Horizontal Pod Autoscaling (HPA)** based on CPU/Memory thresholds and AWS Auto Scaling Groups (ASG) for dynamic node provisioning.

### 2. 🛡️ Advanced DevSecOps Toolchain Expansion
- [ ] **Checkov (IaC Security Scanning):** Integrate Checkov into the Jenkins pipeline to scan Terraform files and Kubernetes/Helm manifests for security compliance (CIS Benchmarks, open security groups, privilege escalation).
- [ ] **DefectDojo (Unified Vulnerability Management):** Deploy DefectDojo to aggregate, deduplicate, and track vulnerabilities discovered across Gitleaks, SonarQube, Trivy, and Checkov in a single centralized dashboard.
- [ ] **OWASP ZAP (Dynamic Application Security Testing - DAST):** Introduce automated dynamic penetration testing into staging environments to test live endpoints against SQL injection, XSS, and broken access controls.
- [ ] **Falco (Cloud-Native Runtime Security):** Deploy Falco daemonsets across K3s worker nodes to monitor kernel system calls and immediately detect anomalous container behaviors (shell execution, namespace escapes, unexpected outbound connections).

---

## 📂 Repository Structure

```text
x-shop/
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
├── K8s-Helm/                               # Production Helm Charts
│   ├── admin/                              # Admin Deployment (4 replicas) & Service
│   ├── backend/                            # Backend Deployment (8 replicas) & Service
│   │   └── templates/eso-secrets.yaml      # External Secrets Operator (SecretStore + ExternalSecret)
│   ├── frontend/                           # Frontend Deployment (8 replicas) & Service
│   └── ingress/                            # Traefik Ingress routing rules (/, /admin, /api)
├── infra-configure/
│   ├── terraform/                          # Terraform IaC files (main.tf, variables, security groups)
│   └── ansible/                            # Ansible setup playbooks & dynamic AWS EC2 inventory
│       └── playbooks/setup_vault_eso.yml   # Automated Vault & ESO deployment playbook
├── ci-cd/
│   └── Jenkinsfile                         # Multi-stage DevSecOps Declarative Pipeline (SonarQube, Trivy, Slack)
├── .gitignore                              # Strict exclusions for secrets, node_modules, kubeconfigs
├── .gitleaksignore                         # Baseline exclusions for Gitleaks secret scanner
└── README.md                               # Project Architecture & Operations Documentation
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

### Step 2: Configure K3s Cluster & Bootstrap Vault via Ansible
```bash
cd ../ansible
# 1. Install K3s Control Plane and join Worker nodes
ansible-playbook -i dynamic_inventory.aws_ec2.yml playbooks/setup-cluster.yml

# 2. Deploy HashiCorp Vault, External Secrets Operator, and inject application secrets
ansible-playbook -i dynamic_inventory.aws_ec2.yml playbooks/setup_vault_eso.yml
```

### Step 3: Verify Cluster & Workload Health
```bash
# Verify all nodes are Ready
kubectl get nodes -o wide

# Verify ExternalSecret synchronization
kubectl get externalsecrets,secretstore -A

# Check all application pods across worker nodes (20 pods)
kubectl get pods -o wide
```

### Step 4: Access the Live Application (Standard Port 80)
Open any node's public IP address directly in your web browser:
- 🛍️ **Storefront:** `http://<PUBLIC_IP>/`
- ⚙️ **Admin Panel:** `http://<PUBLIC_IP>/admin`
- 🔌 **API Health:** `http://<PUBLIC_IP>/api/product/list`

---

## 👨‍💻 Author & DevSecOps Practitioner

**Ganesh Veeraboina**
- **Project role:** DevOps & DevSecOps implementation (hands-on portfolio project)
- **Core Competencies:** Cloud Infrastructure Automation (AWS, Terraform, Ansible), Kubernetes/K3s Architecture, Helm Packaging, Jenkins CI/CD Pipelines, Shift-Left Security (SonarQube, Trivy, Gitleaks, Slack), and Zero-Trust Secrets Management (HashiCorp Vault & ESO).

---

## License

The original DevOps and DevSecOps contributions and associated documentation are licensed under the [MIT License](LICENSE).

Copyright (c) 2026 Ganesh Veeraboina.

The AI-generated application is used as a demonstration workload. This license applies only to material for which the project owner has the necessary licensing rights. Third-party code, dependencies, assets and existing notices remain subject to their respective license terms. The AI-generated application has not been independently audited for third-party licensing compliance.
