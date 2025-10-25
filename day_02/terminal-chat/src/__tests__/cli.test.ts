import * as readline from 'readline';
import { CLI } from '../ui/cli';
import { AIProvider } from '../types';
import { Logger } from '../utils/logger';

// Мокаем readline
jest.mock('readline');
const MockedReadline = readline as jest.Mocked<typeof readline>;

// Мокаем Logger
jest.mock('../utils/logger');

describe('CLI', () => {
  let mockAIProvider: jest.Mocked<AIProvider>;
  let mockLogger: jest.Mocked<Logger>;
  let mockReadlineInterface: jest.Mocked<readline.Interface>;
  let cli: CLI;

  beforeEach(() => {
    // Создаем мок AI провайдера
    mockAIProvider = {
      name: 'test-provider',
      sendMessage: jest.fn(),
      isAvailable: jest.fn().mockReturnValue(true),
      getModel: jest.fn().mockReturnValue('test-model')
    };

    // Создаем мок логгера
    mockLogger = {
      debug: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    } as any;

    // Создаем мок readline интерфейса
    mockReadlineInterface = {
      on: jest.fn(),
      prompt: jest.fn(),
      close: jest.fn(),
      pause: jest.fn(),
      resume: jest.fn(),
      setPrompt: jest.fn(),
      write: jest.fn(),
      question: jest.fn(),
      rl: {} as any,
      history: [] as string[]
    } as any;

    MockedReadline.createInterface.mockReturnValue(mockReadlineInterface);

    cli = new CLI(mockAIProvider, mockLogger);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    test('should initialize with correct parameters', () => {
      expect(MockedReadline.createInterface).toHaveBeenCalledWith({
        input: process.stdin,
        output: process.stdout,
        prompt: '> '
      });
    });

    test('should setup event handlers', () => {
      expect(mockReadlineInterface.on).toHaveBeenCalledWith('line', expect.any(Function));
      expect(mockReadlineInterface.on).toHaveBeenCalledWith('close', expect.any(Function));
      expect(mockReadlineInterface.on).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });
  });

  describe('start', () => {
    test('should start CLI and show welcome message', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

      await cli.start();

      expect(mockReadlineInterface.prompt).toHaveBeenCalled();
      expect(mockLogger.info).toHaveBeenCalledWith('CLI started');
      expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('ДОБРО ПОЖАЛОВАТЬ К ИМПЕРАТОРУ ПАЛПАТИНУ'));

      consoleSpy.mockRestore();
    });
  });

  describe('stop', () => {
    test('should stop CLI and close readline', () => {
      cli.stop();

      expect(mockReadlineInterface.close).toHaveBeenCalled();
      expect(mockLogger.info).toHaveBeenCalledWith('CLI stopped');
    });
  });

  describe('constructor', () => {
    test('should initialize with correct parameters', () => {
      expect(MockedReadline.createInterface).toHaveBeenCalledWith({
        input: process.stdin,
        output: process.stdout,
        prompt: '> '
      });
    });

    test('should setup event handlers', () => {
      expect(mockReadlineInterface.on).toHaveBeenCalledWith('line', expect.any(Function));
      expect(mockReadlineInterface.on).toHaveBeenCalledWith('close', expect.any(Function));
      expect(mockReadlineInterface.on).toHaveBeenCalledWith('SIGINT', expect.any(Function));
    });
  });

  describe('basic functionality', () => {
    test('should create CLI instance', () => {
      expect(cli).toBeDefined();
    });

    test('should have AI provider', () => {
      expect(mockAIProvider).toBeDefined();
      expect(mockAIProvider.name).toBe('test-provider');
    });

    test('should have logger', () => {
      expect(mockLogger).toBeDefined();
    });
  });
});
