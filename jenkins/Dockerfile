FROM jenkins/jenkins:lts

# Temporarily switch to root to install Node.js 24 and Docker CLI
USER root

# Install prerequisites, Docker CLI (client only), and Node.js 24
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates \
      curl \
      gnupg \
    && install -m 0755 -d /etc/apt/keyrings \
    && curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc \
    && chmod a+r /etc/apt/keyrings/docker.asc \
    && . /etc/os-release \
    && echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian ${VERSION_CODENAME} stable" \
       > /etc/apt/sources.list.d/docker.list \
    && curl -fsSL https://deb.nodesource.com/setup_24.x | bash - \
    && apt-get update \
    && apt-get install -y --no-install-recommends \
      docker-ce-cli \
      docker-compose-plugin \
      nodejs \
    && rm -rf /var/lib/apt/lists/*

# Limit controller to 1 build executor to protect local Docker VM memory
RUN mkdir -p /usr/share/jenkins/ref/init.groovy.d \
    && echo 'import jenkins.model.Jenkins; Jenkins.get().setNumExecutors(1)' \
       > /usr/share/jenkins/ref/init.groovy.d/executors.groovy \
    && chmod 0644 /usr/share/jenkins/ref/init.groovy.d/executors.groovy \
    && chown -R jenkins:jenkins /usr/share/jenkins/ref/init.groovy.d

# Drop back to the built-in non-root jenkins user
USER jenkins
