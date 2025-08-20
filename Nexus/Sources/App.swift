import SwiftUI

struct NexusApp: App {
    var body: some Scene {
        WindowGroup {
            ContentView()
        }
        .windowStyle(.hiddenTitleBar)
        .windowResizability(.contentSize)
    }
}

struct ContentView: View {
    @State private var selectedTab = 0
    
    var body: some View {
        TabView(selection: $selectedTab) {
            // Tools Tab
            VStack {
                Image(systemName: "wrench.and.screwdriver")
                    .font(.system(size: 48))
                    .foregroundColor(.blue)
                Text("MCP Tools")
                    .font(.title)
                Text("Connect and manage MCP servers")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            .tabItem {
                Image(systemName: "wrench.and.screwdriver")
                Text("Tools")
            }
            .tag(0)
            
            // Status Tab
            VStack {
                Image(systemName: "chart.line.uptrend.xyaxis")
                    .font(.system(size: 48))
                    .foregroundColor(.green)
                Text("System Status")
                    .font(.title)
                Text("Monitor system health and performance")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            .tabItem {
                Image(systemName: "chart.line.uptrend.xyaxis")
                Text("Status")
            }
            .tag(1)
            
            // Actions Tab
            VStack {
                Image(systemName: "bolt.fill")
                    .font(.system(size: 48))
                    .foregroundColor(.orange)
                Text("Quick Actions")
                    .font(.title)
                Text("Execute common tasks quickly")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            .tabItem {
                Image(systemName: "bolt.fill")
                Text("Actions")
            }
            .tag(2)
            
            // Chat Tab
            VStack {
                Image(systemName: "message.fill")
                    .font(.system(size: 48))
                    .foregroundColor(.purple)
                Text("AI Chat")
                    .font(.title)
                Text("Chat with AI using MCP tools")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            .tabItem {
                Image(systemName: "message.fill")
                Text("Chat")
            }
            .tag(3)
            
            // Settings Tab
            VStack {
                Image(systemName: "gearshape.fill")
                    .font(.system(size: 48))
                    .foregroundColor(.gray)
                Text("Settings")
                    .font(.title)
                Text("Configure servers and preferences")
                    .font(.caption)
                    .foregroundColor(.secondary)
            }
            .tabItem {
                Image(systemName: "gearshape.fill")
                Text("Settings")
            }
            .tag(4)
        }
        .frame(minWidth: 800, minHeight: 600)
    }
}

#Preview {
    ContentView()
}