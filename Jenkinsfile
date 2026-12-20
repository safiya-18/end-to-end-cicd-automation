def verifyDeployment(String project, String hostPort) {
    sh """
        CONTAINER="${project}-api-1"
        STATUS=""
        for i in \$(seq 1 15); do
            STATUS=\$(docker inspect --format='{{.State.Health.Status}}' "\$CONTAINER" 2>/dev/null || echo "missing")
            echo "Health check attempt \$i/15: \$STATUS"
            if [ "\$STATUS" = "healthy" ]; then
                break
            fi
            sleep 3
        done

        if [ "\$STATUS" != "healthy" ]; then
            echo "ERROR: Container \$CONTAINER did not become healthy (status: \$STATUS)"
            docker logs --tail 30 "\$CONTAINER" 2>/dev/null || true
            exit 1
        fi

        HEALTH_CODE=\$(curl -s -o /tmp/health.json -w '%{http_code}' "http://host.docker.internal:${hostPort}/health")
        echo "GET /health -> HTTP \$HEALTH_CODE"
        cat /tmp/health.json; echo ""
        [ "\$HEALTH_CODE" = "200" ] || exit 1

        INFO_CODE=\$(curl -s -o /tmp/info.json -w '%{http_code}' "http://host.docker.internal:${hostPort}/api/info")
        echo "GET /api/info -> HTTP \$INFO_CODE"
        cat /tmp/info.json; echo ""
        [ "\$INFO_CODE" = "200" ] || exit 1
    """
}

pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timeout(time: 10, unit: 'MINUTES')
    }

    environment {
        APP_IMAGE = 'cicd-automation-api'
        IMAGE_TAG = "cicd-automation-api:ci-${env.BUILD_NUMBER}"
        COMPOSE_PROJECT = 'cicd-app'
        HOST_PORT = "${env.HOST_PORT ?: '3000'}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                sh '''
                    echo "Branch: ${GIT_BRANCH:-detached}"
                    git log -1 --oneline
                '''
            }
        }

        stage('Environment Information') {
            steps {
                sh '''
                    echo "Node.js: $(node -v)"
                    echo "npm:     $(npm -v)"
                    echo "Docker:  $(docker --version)"
                    echo "Compose: $(docker compose version)"
                    echo "Build:   #${BUILD_NUMBER}"
                    echo "Commit:  $(git rev-parse --short HEAD)"
                '''
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Lint') {
            steps {
                sh 'npm run lint'
            }
        }

        stage('Automated Tests') {
            steps {
                sh 'npm test'
            }
        }

        stage('Docker Build Verification') {
            steps {
                sh "docker build -t ${IMAGE_TAG} ."
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    if docker image inspect ${APP_IMAGE}:latest >/dev/null 2>&1; then
                        echo "Backing up ${APP_IMAGE}:latest as ${APP_IMAGE}:previous"
                        docker tag ${APP_IMAGE}:latest ${APP_IMAGE}:previous
                    fi
                    echo "Tagging ${IMAGE_TAG} as ${APP_IMAGE}:latest"
                    docker tag ${IMAGE_TAG} ${APP_IMAGE}:latest
                '''
                script {
                    env.DEPLOY_ATTEMPTED = 'true'
                    echo "DEPLOY_ATTEMPTED set to '${env.DEPLOY_ATTEMPTED}' before starting Compose deployment."
                }
                sh "docker compose -p ${COMPOSE_PROJECT} up -d --no-build --remove-orphans"
            }
        }

        stage('Post-Deploy Verification') {
            steps {
                verifyDeployment(env.COMPOSE_PROJECT, env.HOST_PORT)
                sh 'echo "SIMULATED FAILURE: post-deploy verification failed"; exit 1'
            }
        }
    }

    post {
        always {
            echo "Pipeline finished with result: ${currentBuild.currentResult}"
        }
        success {
            echo "CI/CD pipeline succeeded for build #${BUILD_NUMBER} (${APP_IMAGE}:latest)."
        }
        failure {
            script {
                def deployAttempted = (env.DEPLOY_ATTEMPTED == 'true')
                echo "CI/CD pipeline failed for build #${BUILD_NUMBER} (DEPLOY_ATTEMPTED=${deployAttempted})."
                if (deployAttempted) {
                    echo "Deployment or verification failed — initiating rollback..."
                    def hasPrevious = sh(
                        script: "docker image inspect ${APP_IMAGE}:previous >/dev/null 2>&1",
                        returnStatus: true
                    ) == 0

                    if (hasPrevious) {
                        try {
                            sh """
                                echo "Restoring ${APP_IMAGE}:previous as ${APP_IMAGE}:latest"
                                docker tag ${APP_IMAGE}:previous ${APP_IMAGE}:latest
                                docker compose -p ${COMPOSE_PROJECT} up -d --no-build --remove-orphans
                            """
                            verifyDeployment(env.COMPOSE_PROJECT, env.HOST_PORT)
                            echo "Rollback succeeded — previous version is healthy."
                        } catch (Exception rollbackErr) {
                            echo "WARNING: Rollback verification failed: ${rollbackErr.message}"
                        }
                    } else {
                        echo "No ${APP_IMAGE}:previous image found — tearing down failed deployment."
                        sh "docker compose -p ${COMPOSE_PROJECT} down --remove-orphans || true"
                    }
                } else {
                    echo "Failure occurred before deployment — running container (if any) left untouched."
                }
            }
        }
        cleanup {
            sh "docker image inspect ${IMAGE_TAG} >/dev/null 2>&1 && docker rmi -f ${IMAGE_TAG} || true"
        }
    }
}
