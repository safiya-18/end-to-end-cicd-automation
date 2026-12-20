# Jenkins CI Controller (Local Learning Setup)

## What Jenkins Does Here
Jenkins is our Continuous Integration (CI) orchestrator. Running inside a Docker container, it checks out code from GitHub and runs automated linting, testing, and Docker build verification defined in the repository's `Jenkinsfile`.

## Prerequisites
- **Docker Desktop** (running on Windows WSL2) & **Docker Compose**
- At least ~1 GiB free inside the Docker Desktop VM (stop the Phase 3 `api` container before running Jenkins if memory is tight)

## Build & Start Jenkins (Do Not Run Until Task 2)
```powershell
docker compose -f jenkins/docker-compose.yml up -d --build
```
Access the Web UI at `http://localhost:8080` (or override `JENKINS_PORT=8081` if `8080` is busy).

To stop Jenkins cleanly without losing jobs or credentials (stored in `jenkins_home`):
```powershell
docker compose -f jenkins/docker-compose.yml down
```

## Retrieve Initial Admin Password
```powershell
docker compose -f jenkins/docker-compose.yml exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

## Initial Setup & Suggested Plugins
1. Paste the initial admin password into the Jenkins setup wizard.
2. Select **Install suggested plugins** (includes `Git`, `Pipeline`, `Credentials Binding`, and `Timestamper`).
3. Ensure the **GitHub** plugin is installed (**Manage Jenkins -> Plugins**).
4. Create your admin user when prompted.

## Verify Tools Inside the Container
```powershell
docker compose -f jenkins/docker-compose.yml exec jenkins node -v
docker compose -f jenkins/docker-compose.yml exec jenkins npm -v
docker compose -f jenkins/docker-compose.yml exec jenkins docker --version
```

## One-Executor Configuration
`jenkins/Dockerfile` sets `Jenkins.instance.setNumExecutors(1)` via `/usr/share/jenkins/ref/init.groovy.d/executors.groovy`. Running one build at a time prevents concurrent `npm ci` + `docker build` jobs from exhausting the local Docker VM's memory. You can also verify this in **Manage Jenkins -> Nodes -> Built-In Node -> Configure**.

## Docker Socket Security Implications
> [!WARNING]
> **Local Learning Only:** Mounting `/var/run/docker.sock` gives the Jenkins container broad (root-equivalent) control over the host Docker daemon. Never expose this setup to untrusted code or public networks. In production, use isolated build agents or rootless Docker-in-Docker.

We use `group_add: ["${DOCKER_GID:-0}"]` instead of `chmod 777 /var/run/docker.sock` so socket permissions stay restricted.

## Troubleshooting
- **Port `8080` already in use:** Start with `$env:JENKINS_PORT="8081"; docker compose -f jenkins/docker-compose.yml up -d`.
- **`permission denied` on `/var/run/docker.sock`:** On Docker Desktop WSL2, `/var/run/docker.sock` is typically GID `0` (`root`). On native Linux, find your host `docker` GID (`getent group docker | cut -d: -f3`) and pass `DOCKER_GID=<gid>`.
- **Out-of-memory / sluggish builds:** `JAVA_OPTS` caps the JVM heap at `768m`. Close unused containers (`docker compose down`) while running CI builds.
