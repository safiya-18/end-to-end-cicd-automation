pipeline {
    agent any

    options {
        disableConcurrentBuilds()
        timeout(time: 10, unit: 'MINUTES')
    }

    environment {
        IMAGE_TAG = "cicd-automation-api:ci-${env.BUILD_NUMBER}"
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
    }

    post {
        always {
            echo "Pipeline finished with result: ${currentBuild.currentResult}"
        }
        success {
            echo "CI verification succeeded for build #${BUILD_NUMBER} (${IMAGE_TAG})."
        }
        failure {
            echo "CI verification failed for build #${BUILD_NUMBER}. Review the failed stage logs above."
        }
        cleanup {
            sh "docker image inspect ${IMAGE_TAG} >/dev/null 2>&1 && docker rmi -f ${IMAGE_TAG} || true"
        }
    }
}
