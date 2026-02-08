import { HttpClient } from '../../src/utils/http-client';

export class StubHttpClient extends HttpClient {
  private responses = new Map<string, any>();
  
  // Keep your public overrides
  override async get<T>(url: string): Promise<T> { 
    return this.responses.get(url) as T; 
  }

  // REMOVE the handleError override entirely
  // override handleError(error: any): never { ... } 

  register(url: string, response: any) {
    this.responses.set(url, response);
  }
}