// import { PerplexityProvider } from '../providers/PerplexityProvider';
import { ChadGPTProvider } from '../providers/ChadGPTProvider';
import { ApiProviderFactory } from '../providers/ApiProviderFactory';
import { ProviderManager } from '../providers/ProviderManager';
import { Logger } from '../utils/logger';
import { ApiConfig } from '../models/ChatResponse';

// Mock Logger
jest.mock('../utils/logger');
const MockLogger = Logger as jest.MockedClass<typeof Logger>;

describe('AI Providers', () => {
  let mockLogger: jest.Mocked<Logger>;
  let mockConfig: ApiConfig;

  beforeEach(() => {
    mockLogger = {
      info: jest.fn(),
      debug: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    } as any;

    mockConfig = {
      name: 'test',
      apiKey: 'test-key',
      baseUrl: 'https://api.test.com',
      model: 'test-model',
      timeout: 5000,
      enabled: true
    };

    MockLogger.mockImplementation(() => mockLogger);
  });

  describe('ChadGPTProvider', () => {
    test('should create provider with correct name', () => {
      const provider = new ChadGPTProvider(mockConfig, mockLogger);
      expect(provider.name).toBe('chadgpt');
    });

    test('should be available when enabled', () => {
      const provider = new ChadGPTProvider(mockConfig, mockLogger);
      expect(provider.isAvailable()).toBe(true);
    });

    test('should not be available when disabled', () => {
      const disabledConfig = { ...mockConfig, enabled: false };
      const provider = new ChadGPTProvider(disabledConfig, mockLogger);
      expect(provider.isAvailable()).toBe(false);
    });

    test('should return correct model', () => {
      const provider = new ChadGPTProvider(mockConfig, mockLogger);
      expect(provider.getModel()).toBe('test-model');
    });

    test('should generate response', async () => {
      const provider = new ChadGPTProvider(mockConfig, mockLogger);
      const response = await provider.sendMessage('test message');
      expect(response).toBeDefined();
      expect(typeof response).toBe('string');
      expect(response.length).toBeGreaterThan(0);
    });
  });

  describe('ApiProviderFactory', () => {
    test('should create factory with logger', () => {
      const factory = new ApiProviderFactory(mockLogger);
      expect(factory).toBeDefined();
    });

    test('should get available providers', () => {
      const factory = new ApiProviderFactory(mockLogger);
      const providers = factory.getAvailableProviders();
      expect(Array.isArray(providers)).toBe(true);
    });

    test('should get available provider names', () => {
      const factory = new ApiProviderFactory(mockLogger);
      const names = factory.getAvailableProviderNames();
      expect(Array.isArray(names)).toBe(true);
    });
  });

  describe('ProviderManager', () => {
    test('should create manager with logger', () => {
      const manager = new ProviderManager(mockLogger);
      expect(manager).toBeDefined();
    });

    test('should get available providers', () => {
      const manager = new ProviderManager(mockLogger);
      const providers = manager.getAvailableProviders();
      expect(Array.isArray(providers)).toBe(true);
    });

    test('should get stats', () => {
      const manager = new ProviderManager(mockLogger);
      const stats = manager.getStats();
      expect(typeof stats).toBe('object');
    });

    test('should switch provider', async () => {
      const manager = new ProviderManager(mockLogger);
      const availableProviders = manager.getAvailableProviderNames();
      
      if (availableProviders.length > 0) {
        const firstProvider = availableProviders[0];
        if (firstProvider) {
          const result = await manager.switchProvider(firstProvider);
          expect(result).toBe(true);
        }
      }
    });
  });
});
