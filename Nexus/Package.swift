// swift-tools-version: 6.1
import PackageDescription

let package = Package(
    name: "Nexus",
    platforms: [
        .macOS(.v14)
    ],
    products: [
        .executable(
            name: "Nexus",
            targets: ["Nexus"]
        )
    ],
    targets: [
        .executableTarget(
            name: "Nexus")
    ]
)
