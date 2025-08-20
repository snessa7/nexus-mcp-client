"""
Python MCP Client for Seth's MCP System
Async client that connects to multiple MCP servers
"""

import asyncio
import json
import subprocess
import logging
from typing import Dict, Any, List, Optional
from dataclasses import dataclass
from pathlib import Path

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class ServerConfig:
    name: str
    command: str
    args: List[str]
    cwd: Optional[str] = None

@dataclass
class MCPTool:
    name: str
    description: str
    server: str
    schema: Dict[str, Any]

class MCPClient:
    """Async MCP client for multiple server connections"""
    
    def __init__(self):
        self.servers: Dict[str, subprocess.Popen] = {}
        self.tools: Dict[str, MCPTool] = {}
        self.request_id = 0
        
        # Your MCP server configurations
        self.server_configs = [
            ServerConfig(
                name="system",
                command="node",
                args=["/Users/sethpaonessa/Desktop/LIVE/mcp-system/server.js"]
            ),
            ServerConfig(
                name="apple-mcp",
                command="npx",
                args=["apple-mcp"]
            ),
            ServerConfig(
                name="apple-reminders", 
                command="npx",
                args=["apple-reminders"]
            )
        ]
    
    async def initialize(self):
        """Initialize connections to all MCP servers"""
        logger.info("🚀 Initializing Python MCP Client...")
        
        tasks = []
        for config in self.server_configs:
            task = asyncio.create_task(self.connect_server(config))
            tasks.append(task)
        
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        # Process results
        connected = 0
        for i, result in enumerate(results):
            config = self.server_configs[i]
            if isinstance(result, Exception):
                logger.warning(f"⚠️  Failed to connect to {config.name}: {result}")
            else:
                logger.info(f"✅ Connected to {config.name}")
                connected += 1
        
        await self.discover_tools()
        logger.info(f"🎉 Client ready! Connected to {connected} servers")
    
    async def connect_server(self, config: ServerConfig):
        """Connect to a single MCP server"""
        try:
            process = subprocess.Popen(
                [config.command] + config.args,
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                cwd=config.cwd
            )
            
            self.servers[config.name] = process
            
            # Send initialization message
            init_message = {
                "jsonrpc": "2.0",
                "id": self.next_request_id(),
                "method": "initialize",
                "params": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {
                        "sampling": {}
                    },
                    "clientInfo": {
                        "name": "python-mcp-client",
                        "version": "1.0.0"
                    }
                }
            }
            
            await self.send_message(config.name, init_message)
            
        except Exception as e:
            logger.error(f"Failed to connect to {config.name}: {e}")
            raise
    
    async def discover_tools(self):
        """Discover available tools from all connected servers"""
        logger.info("🔍 Discovering available tools...")
        
        for server_name in self.servers.keys():
            try:
                message = {
                    "jsonrpc": "2.0",
                    "id": self.next_request_id(),
                    "method": "tools/list"
                }
                
                response = await self.send_message(server_name, message)
                
                if response and "result" in response:
                    tools = response["result"].get("tools", [])
                    for tool_data in tools:
                        tool = MCPTool(
                            name=tool_data["name"],
                            description=tool_data.get("description", ""),
                            server=server_name,
                            schema=tool_data.get("inputSchema", {})
                        )
                        self.tools[f"{server_name}:{tool.name}"] = tool
                        
            except Exception as e:
                logger.warning(f"Failed to discover tools for {server_name}: {e}")
    
    async def send_message(self, server_name: str, message: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Send a message to a specific server and get response"""
        if server_name not in self.servers:
            raise ValueError(f"Server {server_name} not connected")
        
        process = self.servers[server_name]
        
        try:
            # Send message
            message_str = json.dumps(message) + '\n'
            process.stdin.write(message_str)
            process.stdin.flush()
            
            # Read response (simplified - real implementation needs proper JSON-RPC handling)
            response_line = process.stdout.readline()
            if response_line:
                return json.loads(response_line)
                
        except Exception as e:
            logger.error(f"Error communicating with {server_name}: {e}")
            raise
    
    async def execute_tool(self, server_name: str, tool_name: str, arguments: Dict[str, Any] = None) -> Dict[str, Any]:
        """Execute a tool on a specific server"""
        if arguments is None:
            arguments = {}
            
        logger.info(f"🔧 Executing {server_name}:{tool_name}...")
        
        message = {
            "jsonrpc": "2.0",
            "id": self.next_request_id(),
            "method": "tools/call",
            "params": {
                "name": tool_name,
                "arguments": arguments
            }
        }
        
        response = await self.send_message(server_name, message)
        return response.get("result", {}) if response else {}
    
    def next_request_id(self) -> int:
        """Generate next request ID"""
        self.request_id += 1
        return self.request_id
    
    def list_tools(self):
        """List all available tools"""
        print("📋 Available Tools:")
        for key, tool in self.tools.items():
            print(f"  {key}: {tool.description}")
    
    async def get_system_info(self):
        """Get system information"""
        try:
            result = await self.execute_tool("system", "system_info")
            print("💻 System Information:")
            print(json.dumps(result, indent=2))
        except Exception as e:
            print(f"Error: {e}")
    
    async def list_reminders(self):
        """List Apple reminders"""
        try:
            result = await self.execute_tool("apple-reminders", "list_reminders")
            print("📝 Reminders:")
            print(json.dumps(result, indent=2))
        except Exception as e:
            print(f"Error: {e}")
    
    async def send_apple_message(self, recipient: str, message: str):
        """Send message via Apple Messages"""
        try:
            result = await self.execute_tool("apple-mcp", "messages_compose_message", {
                "recipient": recipient,
                "message": message,
                "auto": True
            })
            print("📱 Message sent!")
            return result
        except Exception as e:
            print(f"Error: {e}")
    
    async def interactive_mode(self):
        """Interactive command mode"""
        print("🎯 Interactive Mode - Available commands:")
        print("  tools    - List available tools")
        print("  system   - Get system information") 
        print("  reminders- List reminders")
        print("  message  - Send Apple message")
        print("  quit     - Exit")
        
        while True:
            try:
                command = input("\n> ").strip().lower()
                
                if command == "quit":
                    break
                elif command == "tools":
                    self.list_tools()
                elif command == "system":
                    await self.get_system_info()
                elif command == "reminders":
                    await self.list_reminders()
                elif command == "message":
                    recipient = input("Recipient: ")
                    message = input("Message: ")
                    await self.send_apple_message(recipient, message)
                else:
                    print("Unknown command")
                    
            except KeyboardInterrupt:
                break
            except Exception as e:
                print(f"Error: {e}")
        
        print("👋 Goodbye!")
    
    def cleanup(self):
        """Clean up server processes"""
        for name, process in self.servers.items():
            try:
                process.terminate()
                process.wait(timeout=5)
            except:
                process.kill()

async def main():
    """Main entry point"""
    client = MCPClient()
    
    try:
        await client.initialize()
        await client.interactive_mode()
    finally:
        client.cleanup()

if __name__ == "__main__":
    asyncio.run(main())