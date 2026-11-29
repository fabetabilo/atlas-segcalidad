// Pipeline de pruebas automatizadas Atlas
//
// Alcance: verifica el entorno, ejecuta las pruebas E2E con Selenium y registra los resultados con su evidencia.
//
// El entorno de pruebas debe estar levantado ANTES de ejecutar el pipeline
// (ver docs/release/ENTORNO-PRUEBAS.md). El motivo esta explicado en
// docs/release/JENKINS.md

pipeline {
    agent any

    options {
        timeout(time: 20, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    environment {
        // Jenkins corre en un contenedor y alcanza los servicios publicados por el equipo anfitrion a traves de host.docker.internal
        API_URL      = 'http://host.docker.internal:4450'
        FRONTEND_URL = 'http://host.docker.internal:3350'
        CHROME_URL   = 'http://host.docker.internal:4444'
        SELENIUM_URL = 'http://host.docker.internal:4444'
        BASE_URL     = 'http://atlas-frontend'
    }

    stages {
        stage('Preparar') {
            steps {
                sh 'node --version'
                dir('TESTS') {
                    sh 'npm install --no-audit --no-fund'
                }
            }
        }

        stage('Verificar entorno') {
            // si esta etapa falla, el problema es de infraestructura y no un hallazgo del software: entonces las pruebas no deben ejecutarse
            steps {
                dir('TESTS') {
                    sh 'node scripts/esperar-entorno.mjs'
                }
            }
        }

        stage('Pruebas E2E') {
            steps {
                catchError(buildResult: 'UNSTABLE', stageResult: 'FAILURE', message: 'Hay requisitos del ERS v2.0 sin implementar') {
                    dir('TESTS') {
                        sh 'npm test'
                    }
                }
            }
        }
    }

    post {
        always {
            junit testResults: 'TESTS/reports/junit.xml', allowEmptyResults: true
            archiveArtifacts artifacts: 'TESTS/reports/**', allowEmptyArchive: true
        }
        unstable {
            echo 'Build INESTABLE: el entorno respondio y hay requisitos sin implementar. Ver Test Result y las capturas en Artifacts.'
        }
        failure {
            echo 'Build FALLIDO: problema de entorno o de configuracion, no un hallazgo del software.'
        }
        success {
            echo 'Build CORRECTO: todos los requisitos verificados se cumplen.'
        }
    }
}
