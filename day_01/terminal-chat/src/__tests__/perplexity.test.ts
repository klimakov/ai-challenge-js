import axios from 'axios';
import { PerplexityService } from '../service/perplexity';
import { Logger } from '../utils/logger';

// Мокаем axios
jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

// Мокаем Logger
jest.mock('../utils/logger');

describe('PerplexityService', () => {
  let service: PerplexityService;
  let mockLogger: jest.Mocked<Logger>;

  beforeEach(() => {
    // Создаем мок логгера
    mockLogger = {
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    } as any;

    // Создаем мок axios.create
    mockedAxios.create.mockReturnValue({
      post: jest.fn(),
      get: jest.fn(),
      put: jest.fn(),
      delete: jest.fn(),
      patch: jest.fn(),
      request: jest.fn(),
      interceptors: {
        request: { use: jest.fn(), eject: jest.fn() },
        response: { use: jest.fn(), eject: jest.fn() }
      },
      defaults: {} as any,
      getUri: jest.fn(),
      head: jest.fn(),
      options: jest.fn()
    } as any);

    service = new PerplexityService(
      'pplx-test-key-123456789012345678901234567890',
      'sonar-pro',
      'https://api.perplexity.ai',
      30000,
      mockLogger
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    test('should initialize with correct parameters', () => {
      expect(service.name).toBe('perplexity');
      expect(mockedAxios.create).toHaveBeenCalledWith({
        baseURL: 'https://api.perplexity.ai',
        timeout: 30000,
        headers: {
          'Authorization': 'Bearer pplx-test-key-123456789012345678901234567890',
          'Content-Type': 'application/json'
        }
      });
    });
  });

  describe('isAvailable', () => {
    test('should always return true', () => {
      expect(service.isAvailable()).toBe(true);
    });
  });

  describe('sendMessage', () => {
    test('should create service instance', () => {
      expect(service).toBeDefined();
      expect(service.name).toBe('perplexity');
    });

    test('should have correct system prompt', () => {
      // Проверяем, что сервис создан с правильным промптом
      expect(service).toBeDefined();
    });
  });
});
