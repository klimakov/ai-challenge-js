# Day 06: Обучение - Тестирование моделей

## 🎯 Цель обучения

Научиться создавать комплексные системы тестирования AI моделей с автоматическим сбором метрик, генерацией отчетов и сравнением производительности различных провайдеров.

## 📚 Основные концепции

### 1. Тестирование AI моделей

**Что это:** Процесс оценки качества, производительности и надежности AI моделей через систематическое выполнение тестовых сценариев.

**Типы тестирования:**
- **Функциональное тестирование** - проверка корректности ответов
- **Производительное тестирование** - измерение скорости и ресурсов
- **Нагрузочное тестирование** - поведение под нагрузкой
- **Регрессионное тестирование** - проверка стабильности

**Метрики качества:**
- **Accuracy** - точность ответов
- **Relevance** - релевантность ответов
- **Creativity** - креативность и разнообразие
- **Consistency** - консистентность ответов

### 2. Batch Processing

**Что это:** Обработка больших объемов данных пакетами для эффективного использования ресурсов.

**Паттерны:**
- **Job Scheduling** - планирование заданий
- **Parallel Processing** - параллельная обработка
- **Error Handling** - обработка ошибок
- **Progress Tracking** - отслеживание прогресса

**Примеры:**
- Apache Airflow
- Celery
- Bull Queue
- Agenda

### 3. Метрики и аналитика

**Что это:** Систематический сбор, анализ и визуализация данных о производительности системы.

**Типы метрик:**
- **Performance Metrics** - производительность
- **Quality Metrics** - качество
- **Business Metrics** - бизнес-метрики
- **Technical Metrics** - технические метрики

## 🧪 Тестирование

### 1. Test Framework Setup

**Jest конфигурация:**
```typescript
// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts']
};
```

**Test Setup:**
```typescript
// src/test/setup.ts
import { TestDatabase } from './helpers/TestDatabase';
import { MockAIProvider } from './mocks/MockAIProvider';

beforeAll(async () => {
  await TestDatabase.setup();
});

afterAll(async () => {
  await TestDatabase.cleanup();
});

beforeEach(() => {
  jest.clearAllMocks();
});
```

### 2. Test Data Management

**Test Data Factory:**
```typescript
class TestDataFactory {
  static createTestMessage(): TestMessage {
    return {
      id: uuidv4(),
      content: 'Test message',
      timestamp: new Date(),
      provider: 'perplexity',
      expectedResponse: 'Expected response'
    };
  }

  static createTestSuite(): TestSuite {
    return {
      id: uuidv4(),
      name: 'Basic Functionality Tests',
      description: 'Tests for basic AI functionality',
      testCases: this.generateTestCases(10),
      createdAt: new Date()
    };
  }

  static generateTestCases(count: number): TestCase[] {
    return Array.from({ length: count }, (_, i) => ({
      id: uuidv4(),
      input: `Test input ${i + 1}`,
      expectedOutput: `Expected output ${i + 1}`,
      category: 'general',
      difficulty: 'easy'
    }));
  }
}
```

**Mock AI Providers:**
```typescript
class MockAIProvider implements AIProvider {
  private responses: Map<string, string> = new Map();
  private delay: number = 0;

  setResponse(input: string, response: string): void {
    this.responses.set(input, response);
  }

  setDelay(delay: number): void {
    this.delay = delay;
  }

  async processMessage(message: string): Promise<string> {
    if (this.delay > 0) {
      await new Promise(resolve => setTimeout(resolve, this.delay));
    }

    return this.responses.get(message) || 'Default mock response';
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }
}
```

### 3. Test Execution

**Test Runner:**
```typescript
class TestRunner {
  private providers: Map<string, AIProvider> = new Map();
  private results: TestResult[] = [];

  async runTestSuite(suite: TestSuite): Promise<TestResult[]> {
    const results: TestResult[] = [];

    for (const testCase of suite.testCases) {
      for (const [providerName, provider] of this.providers) {
        const result = await this.runTestCase(testCase, provider, providerName);
        results.push(result);
      }
    }

    this.results = results;
    return results;
  }

  private async runTestCase(
    testCase: TestCase, 
    provider: AIProvider, 
    providerName: string
  ): Promise<TestResult> {
    const startTime = Date.now();
    
    try {
      const response = await provider.processMessage(testCase.input);
      const endTime = Date.now();
      
      return {
        id: uuidv4(),
        testCaseId: testCase.id,
        provider: providerName,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: response,
        executionTime: endTime - startTime,
        success: this.evaluateResponse(response, testCase.expectedOutput),
        timestamp: new Date()
      };
    } catch (error) {
      return {
        id: uuidv4(),
        testCaseId: testCase.id,
        provider: providerName,
        input: testCase.input,
        expectedOutput: testCase.expectedOutput,
        actualOutput: '',
        executionTime: 0,
        success: false,
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  private evaluateResponse(actual: string, expected: string): boolean {
    // Простая оценка - можно заменить на более сложную логику
    return actual.toLowerCase().includes(expected.toLowerCase());
  }
}
```

## 📊 Метрики и аналитика

### 1. Metrics Collection

**Metrics Collector:**
```typescript
class MetricsCollector {
  private metrics: Map<string, Metric> = new Map();

  recordExecutionTime(provider: string, testCase: string, time: number): void {
    const key = `execution_time_${provider}_${testCase}`;
    const metric = this.metrics.get(key) || {
      name: key,
      type: 'histogram',
      values: [],
      provider,
      testCase
    };
    
    metric.values.push(time);
    this.metrics.set(key, metric);
  }

  recordSuccessRate(provider: string, successCount: number, totalCount: number): void {
    const rate = (successCount / totalCount) * 100;
    const key = `success_rate_${provider}`;
    
    this.metrics.set(key, {
      name: key,
      type: 'gauge',
      value: rate,
      provider
    });
  }

  recordQualityScore(provider: string, score: number): void {
    const key = `quality_score_${provider}`;
    
    this.metrics.set(key, {
      name: key,
      type: 'gauge',
      value: score,
      provider
    });
  }

  getMetrics(): Map<string, Metric> {
    return this.metrics;
  }
}
```

**Quality Assessment:**
```typescript
class QualityAssessor {
  assessResponse(actual: string, expected: string): QualityScore {
    return {
      accuracy: this.calculateAccuracy(actual, expected),
      relevance: this.calculateRelevance(actual, expected),
      creativity: this.calculateCreativity(actual),
      consistency: this.calculateConsistency(actual),
      overall: 0 // Будет рассчитано на основе других метрик
    };
  }

  private calculateAccuracy(actual: string, expected: string): number {
    // Простая оценка точности на основе совпадения слов
    const actualWords = actual.toLowerCase().split(' ');
    const expectedWords = expected.toLowerCase().split(' ');
    
    const commonWords = actualWords.filter(word => expectedWords.includes(word));
    return (commonWords.length / expectedWords.length) * 100;
  }

  private calculateRelevance(actual: string, expected: string): number {
    // Оценка релевантности на основе семантического сходства
    // В реальном проекте здесь можно использовать embedding модели
    return Math.random() * 100; // Заглушка
  }

  private calculateCreativity(actual: string): number {
    // Оценка креативности на основе разнообразия слов и фраз
    const words = actual.toLowerCase().split(' ');
    const uniqueWords = new Set(words);
    return (uniqueWords.size / words.length) * 100;
  }

  private calculateConsistency(actual: string): number {
    // Оценка консистентности - в реальном проекте нужно сравнивать с предыдущими ответами
    return Math.random() * 100; // Заглушка
  }
}
```

### 2. Data Analysis

**Statistical Analysis:**
```typescript
class StatisticalAnalyzer {
  calculateMean(values: number[]): number {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }

  calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    
    return sorted.length % 2 === 0
      ? (sorted[mid - 1] + sorted[mid]) / 2
      : sorted[mid];
  }

  calculateStandardDeviation(values: number[]): number {
    const mean = this.calculateMean(values);
    const squaredDiffs = values.map(value => Math.pow(value - mean, 2));
    const avgSquaredDiff = this.calculateMean(squaredDiffs);
    
    return Math.sqrt(avgSquaredDiff);
  }

  calculatePercentile(values: number[], percentile: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    
    return sorted[index];
  }
}
```

**Trend Analysis:**
```typescript
class TrendAnalyzer {
  analyzeTrends(results: TestResult[]): TrendAnalysis {
    const groupedByProvider = this.groupByProvider(results);
    const trends: Map<string, Trend> = new Map();

    for (const [provider, providerResults] of groupedByProvider) {
      const executionTimes = providerResults.map(r => r.executionTime);
      const successRates = this.calculateSuccessRates(providerResults);
      
      trends.set(provider, {
        executionTime: this.calculateTrend(executionTimes),
        successRate: this.calculateTrend(successRates),
        quality: this.calculateQualityTrend(providerResults)
      });
    }

    return { trends };
  }

  private calculateTrend(values: number[]): TrendDirection {
    if (values.length < 2) return 'stable';
    
    const firstHalf = values.slice(0, Math.floor(values.length / 2));
    const secondHalf = values.slice(Math.floor(values.length / 2));
    
    const firstHalfMean = this.calculateMean(firstHalf);
    const secondHalfMean = this.calculateMean(secondHalf);
    
    const change = ((secondHalfMean - firstHalfMean) / firstHalfMean) * 100;
    
    if (change > 5) return 'improving';
    if (change < -5) return 'declining';
    return 'stable';
  }
}
```

## 📈 Отчеты и визуализация

### 1. Report Generation

**HTML Report Generator:**
```typescript
class HTMLReportGenerator {
  generateReport(results: TestResult[], metrics: Map<string, Metric>): string {
    const template = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>AI Model Test Report</title>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { background: #f0f0f0; padding: 20px; border-radius: 5px; }
          .section { margin: 20px 0; }
          .metric { display: inline-block; margin: 10px; padding: 10px; border: 1px solid #ccc; }
          .chart { width: 400px; height: 300px; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>AI Model Test Report</h1>
          <p>Generated: ${new Date().toISOString()}</p>
        </div>
        
        <div class="section">
          <h2>Summary</h2>
          ${this.generateSummary(results)}
        </div>
        
        <div class="section">
          <h2>Performance Metrics</h2>
          ${this.generatePerformanceMetrics(metrics)}
        </div>
        
        <div class="section">
          <h2>Charts</h2>
          <canvas id="executionTimeChart" class="chart"></canvas>
          <canvas id="successRateChart" class="chart"></canvas>
        </div>
        
        <script>
          ${this.generateChartScripts(results)}
        </script>
      </body>
      </html>
    `;
    
    return template;
  }

  private generateSummary(results: TestResult[]): string {
    const totalTests = results.length;
    const successfulTests = results.filter(r => r.success).length;
    const successRate = (successfulTests / totalTests) * 100;
    
    return `
      <div class="metric">
        <h3>Total Tests</h3>
        <p>${totalTests}</p>
      </div>
      <div class="metric">
        <h3>Successful Tests</h3>
        <p>${successfulTests}</p>
      </div>
      <div class="metric">
        <h3>Success Rate</h3>
        <p>${successRate.toFixed(2)}%</p>
      </div>
    `;
  }

  private generatePerformanceMetrics(metrics: Map<string, Metric>): string {
    let html = '';
    
    for (const [name, metric] of metrics) {
      if (metric.type === 'histogram') {
        const mean = this.calculateMean(metric.values);
        const median = this.calculateMedian(metric.values);
        
        html += `
          <div class="metric">
            <h3>${name}</h3>
            <p>Mean: ${mean.toFixed(2)}ms</p>
            <p>Median: ${median.toFixed(2)}ms</p>
          </div>
        `;
      } else if (metric.type === 'gauge') {
        html += `
          <div class="metric">
            <h3>${name}</h3>
            <p>${metric.value.toFixed(2)}</p>
          </div>
        `;
      }
    }
    
    return html;
  }

  private generateChartScripts(results: TestResult[]): string {
    const executionTimes = this.groupExecutionTimesByProvider(results);
    const successRates = this.calculateSuccessRatesByProvider(results);
    
    return `
      // Execution Time Chart
      new Chart(document.getElementById('executionTimeChart'), {
        type: 'bar',
        data: {
          labels: ${JSON.stringify(Object.keys(executionTimes))},
          datasets: [{
            label: 'Average Execution Time (ms)',
            data: ${JSON.stringify(Object.values(executionTimes))},
            backgroundColor: 'rgba(54, 162, 235, 0.2)',
            borderColor: 'rgba(54, 162, 235, 1)',
            borderWidth: 1
          }]
        },
        options: {
          scales: {
            y: {
              beginAtZero: true
            }
          }
        }
      });
      
      // Success Rate Chart
      new Chart(document.getElementById('successRateChart'), {
        type: 'doughnut',
        data: {
          labels: ${JSON.stringify(Object.keys(successRates))},
          datasets: [{
            data: ${JSON.stringify(Object.values(successRates))},
            backgroundColor: [
              'rgba(255, 99, 132, 0.2)',
              'rgba(54, 162, 235, 0.2)',
              'rgba(255, 205, 86, 0.2)'
            ]
          }]
        }
      });
    `;
  }
}
```

### 2. Chart Generation

**Chart.js Integration:**
```typescript
class ChartGenerator {
  generateExecutionTimeChart(results: TestResult[]): ChartConfiguration {
    const groupedResults = this.groupByProvider(results);
    const providers = Array.from(groupedResults.keys());
    const avgExecutionTimes = providers.map(provider => {
      const providerResults = groupedResults.get(provider)!;
      const times = providerResults.map(r => r.executionTime);
      return this.calculateMean(times);
    });

    return {
      type: 'bar',
      data: {
        labels: providers,
        datasets: [{
          label: 'Average Execution Time (ms)',
          data: avgExecutionTimes,
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Execution Time (ms)'
            }
          },
          x: {
            title: {
              display: true,
              text: 'AI Provider'
            }
          }
        }
      }
    };
  }

  generateSuccessRateChart(results: TestResult[]): ChartConfiguration {
    const groupedResults = this.groupByProvider(results);
    const providers = Array.from(groupedResults.keys());
    const successRates = providers.map(provider => {
      const providerResults = groupedResults.get(provider)!;
      const successful = providerResults.filter(r => r.success).length;
      return (successful / providerResults.length) * 100;
    });

    return {
      type: 'doughnut',
      data: {
        labels: providers,
        datasets: [{
          data: successRates,
          backgroundColor: [
            'rgba(255, 99, 132, 0.2)',
            'rgba(54, 162, 235, 0.2)',
            'rgba(255, 205, 86, 0.2)',
            'rgba(75, 192, 192, 0.2)'
          ],
          borderColor: [
            'rgba(255, 99, 132, 1)',
            'rgba(54, 162, 235, 1)',
            'rgba(255, 205, 86, 1)',
            'rgba(75, 192, 192, 1)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        plugins: {
          legend: {
            position: 'top'
          },
          title: {
            display: true,
            text: 'Success Rate by Provider'
          }
        }
      }
    };
  }
}
```

## 🔄 Batch Processing

### 1. Job Scheduling

**Job Scheduler:**
```typescript
class JobScheduler {
  private jobs: Map<string, Job> = new Map();
  private isRunning = false;

  scheduleJob(job: Job): void {
    this.jobs.set(job.id, job);
  }

  async start(): Promise<void> {
    this.isRunning = true;
    
    while (this.isRunning) {
      const dueJobs = this.getDueJobs();
      
      for (const job of dueJobs) {
        await this.executeJob(job);
      }
      
      await this.sleep(1000); // Проверяем каждую секунду
    }
  }

  stop(): void {
    this.isRunning = false;
  }

  private getDueJobs(): Job[] {
    const now = new Date();
    return Array.from(this.jobs.values())
      .filter(job => job.nextRun <= now && job.status === 'scheduled');
  }

  private async executeJob(job: Job): Promise<void> {
    try {
      job.status = 'running';
      job.lastRun = new Date();
      
      await job.execute();
      
      job.status = 'completed';
      job.nextRun = this.calculateNextRun(job);
    } catch (error) {
      job.status = 'failed';
      job.lastError = error.message;
      job.retryCount++;
      
      if (job.retryCount < job.maxRetries) {
        job.nextRun = new Date(Date.now() + job.retryDelay);
        job.status = 'scheduled';
      }
    }
  }

  private calculateNextRun(job: Job): Date {
    const interval = job.interval || 24 * 60 * 60 * 1000; // 24 часа по умолчанию
    return new Date(Date.now() + interval);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

### 2. Parallel Processing

**Parallel Test Executor:**
```typescript
class ParallelTestExecutor {
  private maxConcurrency: number;
  private activeJobs: Set<Promise<void>> = new Set();

  constructor(maxConcurrency: number = 5) {
    this.maxConcurrency = maxConcurrency;
  }

  async executeTests(testCases: TestCase[], providers: AIProvider[]): Promise<TestResult[]> {
    const results: TestResult[] = [];
    const tasks: Array<() => Promise<TestResult[]>> = [];

    // Создаем задачи для каждого провайдера
    for (const provider of providers) {
      tasks.push(() => this.executeTestsForProvider(testCases, provider));
    }

    // Выполняем задачи параллельно
    const taskResults = await this.executeInParallel(tasks, this.maxConcurrency);
    
    // Объединяем результаты
    for (const taskResult of taskResults) {
      results.push(...taskResult);
    }

    return results;
  }

  private async executeTestsForProvider(
    testCases: TestCase[], 
    provider: AIProvider
  ): Promise<TestResult[]> {
    const results: TestResult[] = [];
    
    for (const testCase of testCases) {
      const result = await this.executeTestCase(testCase, provider);
      results.push(result);
    }
    
    return results;
  }

  private async executeInParallel<T>(
    tasks: Array<() => Promise<T>>, 
    maxConcurrency: number
  ): Promise<T[]> {
    const results: T[] = [];
    const executing: Promise<void>[] = [];

    for (const task of tasks) {
      const promise = this.executeTask(task, results);
      executing.push(promise);

      if (executing.length >= maxConcurrency) {
        await Promise.race(executing);
        executing.splice(executing.findIndex(p => p === promise), 1);
      }
    }

    await Promise.all(executing);
    return results;
  }

  private async executeTask<T>(
    task: () => Promise<T>, 
    results: T[]
  ): Promise<void> {
    try {
      const result = await task();
      results.push(result);
    } catch (error) {
      console.error('Task execution failed:', error);
    }
  }
}
```

## 🎯 Лучшие практики

### 1. Test Design
- Создавайте репрезентативные тестовые данные
- Используйте различные типы тестовых случаев
- Реализуйте автоматическую генерацию тестов
- Валидируйте результаты тестов

### 2. Performance Testing
- Тестируйте под различными нагрузками
- Измеряйте время ответа и использование ресурсов
- Мониторьте производительность в реальном времени
- Оптимизируйте на основе результатов

### 3. Reporting
- Создавайте понятные и информативные отчеты
- Используйте визуализацию для лучшего понимания
- Автоматизируйте генерацию отчетов
- Сохраняйте историю тестирования

### 4. CI/CD Integration
- Интегрируйте тестирование в pipeline
- Автоматизируйте запуск тестов
- Настройте уведомления о результатах
- Реализуйте качественные ворота

## 🔄 Следующие шаги

1. **Создайте базовую структуру тестирования** с Jest и TypeScript
2. **Реализуйте сбор метрик** и анализ производительности
3. **Добавьте генерацию отчетов** с графиками и диаграммами
4. **Настройте batch processing** для больших объемов тестов
5. **Интегрируйте с CI/CD** для автоматического тестирования
6. **Добавьте мониторинг** и алерты
7. **Оптимизируйте производительность** тестирования

Помните: качественное тестирование AI моделей требует не только технических навыков, но и понимания предметной области и бизнес-требований.