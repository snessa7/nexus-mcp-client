import React, { useState, useEffect } from 'react';
import { 
  ComputerDesktopIcon, 
  CpuChipIcon, 
  ChatBubbleLeftRightIcon,
  ListBulletIcon,
  PlayIcon,
  ServerIcon
} from '@heroicons/react/24/outline';

// MCP Web Client Component
const MCPWebClient = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [servers, setServers] = useState([]);
  const [tools, setTools] = useState([]);
  const [selectedTool, setSelectedTool] = useState(null);
  const [toolArgs, setToolArgs] = useState('{}');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Initialize connection to MCP proxy server
  useEffect(() => {
    initializeConnection();
  }, []);

  const initializeConnection = async () => {
    try {
      const response = await fetch('/api/mcp/initialize', {
        method: 'POST'
      });
      
      if (response.ok) {
        setIsConnected(true);
        await loadServers();
        await loadTools();
      }
    } catch (error) {
      console.error('Failed to initialize MCP connection:', error);
    }
  };

  const loadServers = async () => {
    try {
      const response = await fetch('/api/mcp/servers');
      const data = await response.json();
      setServers(data.servers || []);
    } catch (error) {
      console.error('Failed to load servers:', error);
    }
  };

  const loadTools = async () => {
    try {
      const response = await fetch('/api/mcp/tools');
      const data = await response.json();
      setTools(data.tools || []);
    } catch (error) {
      console.error('Failed to load tools:', error);
    }
  };

  const executeTool = async () => {
    if (!selectedTool) return;
    
    setLoading(true);
    try {
      const args = JSON.parse(toolArgs);
      const response = await fetch('/api/mcp/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          server: selectedTool.server,
          tool: selectedTool.name,
          arguments: args
        })
      });
      
      const result = await response.json();
      
      setResults(prev => [{
        id: Date.now(),
        tool: `${selectedTool.server}:${selectedTool.name}`,
        args,
        result,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev]);
      
    } catch (error) {
      console.error('Failed to execute tool:', error);
      setResults(prev => [{
        id: Date.now(),
        tool: `${selectedTool.server}:${selectedTool.name}`,
        args: toolArgs,
        error: error.message,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev]);
    } finally {
      setLoading(false);
    }
  };

  // Quick Actions
  const quickActions = [
    {
      name: 'System Info',
      icon: CpuChipIcon,
      server: 'system',
      tool: 'system_info',
      args: {}
    },
    {
      name: 'List Reminders',
      icon: ListBulletIcon,
      server: 'apple-reminders',
      tool: 'list_reminders',
      args: {}
    },
    {
      name: 'Memory Info',
      icon: ComputerDesktopIcon,
      server: 'system',
      tool: 'memory_info',
      args: {}
    }
  ];

  const executeQuickAction = async (action) => {
    setLoading(true);
    try {
      const response = await fetch('/api/mcp/execute', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          server: action.server,
          tool: action.tool,
          arguments: action.args
        })
      });
      
      const result = await response.json();
      
      setResults(prev => [{
        id: Date.now(),
        tool: `${action.server}:${action.tool}`,
        args: action.args,
        result,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev]);
      
    } catch (error) {
      console.error('Failed to execute quick action:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Seth's MCP System Dashboard
              </h1>
              <p className="text-gray-600 mt-1">
                Web interface for Model Context Protocol servers
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
              <span className="text-sm text-gray-600">
                {isConnected ? `Connected to ${servers.length} servers` : 'Disconnected'}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Quick Actions & Tools */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Quick Actions
              </h2>
              <div className="space-y-2">
                {quickActions.map((action, index) => (
                  <button
                    key={index}
                    onClick={() => executeQuickAction(action)}
                    disabled={loading || !isConnected}
                    className="w-full flex items-center space-x-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 transition-colors"
                  >
                    <action.icon className="w-5 h-5 text-blue-600" />
                    <span className="text-sm font-medium">{action.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Available Tools */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">
                Available Tools
              </h2>
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {tools.map((tool, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedTool(tool)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedTool?.name === tool.name && selectedTool?.server === tool.server
                        ? 'bg-blue-50 border border-blue-200'
                        : 'border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className="font-medium text-sm">{tool.server}:{tool.name}</div>
                    <div className="text-xs text-gray-600 mt-1">{tool.description}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Middle Column - Tool Execution */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Execute Tool
            </h2>
            
            {selectedTool ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Selected Tool
                  </label>
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="font-medium">{selectedTool.server}:{selectedTool.name}</div>
                    <div className="text-sm text-gray-600 mt-1">{selectedTool.description}</div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Arguments (JSON)
                  </label>
                  <textarea
                    value={toolArgs}
                    onChange={(e) => setToolArgs(e.target.value)}
                    rows={6}
                    className="w-full p-3 border border-gray-300 rounded-lg font-mono text-sm"
                    placeholder='{"key": "value"}'
                  />
                </div>

                <button
                  onClick={executeTool}
                  disabled={loading || !isConnected}
                  className="w-full flex items-center justify-center space-x-2 p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  <PlayIcon className="w-4 h-4" />
                  <span>{loading ? 'Executing...' : 'Execute Tool'}</span>
                </button>
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <ServerIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                <p>Select a tool from the left panel to execute</p>
              </div>
            )}
          </div>

          {/* Right Column - Results */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Execution Results
            </h2>
            
            <div className="space-y-4 max-h-96 overflow-y-auto">
              {results.length > 0 ? (
                results.map((result) => (
                  <div key={result.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-sm">{result.tool}</span>
                      <span className="text-xs text-gray-500">{result.timestamp}</span>
                    </div>
                    
                    <div className="space-y-2">
                      <div>
                        <div className="text-xs font-medium text-gray-700">Arguments:</div>
                        <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                          {JSON.stringify(result.args, null, 2)}
                        </pre>
                      </div>
                      
                      <div>
                        <div className="text-xs font-medium text-gray-700">
                          {result.error ? 'Error:' : 'Result:'}
                        </div>
                        <pre className={`text-xs p-2 rounded overflow-x-auto ${
                          result.error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'
                        }`}>
                          {JSON.stringify(result.error || result.result, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500">
                  <ChatBubbleLeftRightIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                  <p>No results yet</p>
                  <p className="text-sm">Execute a tool to see results here</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MCPWebClient;