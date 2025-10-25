import { JsonProcessor } from '../utils/JsonProcessor';
import { JsonConfiguration } from '../config/JsonConfiguration';
import { ChatResponse } from '../models/ChatResponse';

describe('JSON Processing', () => {
  describe('JsonProcessor', () => {
    test('should format response correctly', () => {
      const response = 'Test response';
      const api = 'test-api';
      const model = 'test-model';
      
      const result = JsonProcessor.formatResponse(response, api, model);
      const parsed = JSON.parse(result);
      
      expect(parsed.response).toBe(response);
      expect(parsed.api).toBe(api);
      expect(parsed.model).toBe(model);
      expect(parsed.timestamp).toBeDefined();
    });

    test('should parse response correctly', () => {
      const chatResponse: ChatResponse = {
        response: 'Test response',
        api: 'test-api',
        timestamp: '2024-01-01T00:00:00.000Z',
        model: 'test-model'
      };
      
      const jsonString = JSON.stringify(chatResponse);
      const parsed = JsonProcessor.parseResponse(jsonString);
      
      expect(parsed).toEqual(chatResponse);
    });

    test('should validate JSON correctly', () => {
      expect(JsonProcessor.isValidJson('{"test": "value"}')).toBe(true);
      expect(JsonProcessor.isValidJson('invalid json')).toBe(false);
      expect(JsonProcessor.isValidJson('')).toBe(false);
    });

    test('should pretty print object', () => {
      const obj = { test: 'value', nested: { key: 'value' } };
      const result = JsonProcessor.prettyPrint(obj);
      
      expect(result).toContain('"test": "value"');
      expect(result).toContain('"nested"');
      expect(result).toContain('"key": "value"');
    });

    test('should create rich response with metadata', () => {
      const response = 'Test response';
      const api = 'test-api';
      const model = 'test-model';
      const metadata = { custom: 'data' };
      
      const result = JsonProcessor.createRichResponse(response, api, model, metadata);
      const parsed = JSON.parse(result);
      
      expect(parsed.response).toBe(response);
      expect(parsed.api).toBe(api);
      expect(parsed.model).toBe(model);
      expect(parsed.metadata).toEqual(metadata);
    });
  });

  describe('JsonConfiguration', () => {
    test('should initialize with default values', () => {
      const config = new JsonConfiguration();
      
      expect(config.isEnabled()).toBe(false);
      expect(config.getConfig().prettyPrint).toBe(true);
      expect(config.getConfig().includeMetadata).toBe(true);
    });

    test('should enable JSON mode', () => {
      const config = new JsonConfiguration();
      config.enable();
      
      expect(config.isEnabled()).toBe(true);
    });

    test('should disable JSON mode', () => {
      const config = new JsonConfiguration();
      config.enable();
      config.disable();
      
      expect(config.isEnabled()).toBe(false);
    });

    test('should update configuration', () => {
      const config = new JsonConfiguration();
      config.setConfig({ prettyPrint: false, includeMetadata: false });
      
      const configData = config.getConfig();
      expect(configData.prettyPrint).toBe(false);
      expect(configData.includeMetadata).toBe(false);
    });
  });
});
