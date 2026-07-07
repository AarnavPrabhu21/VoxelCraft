# VoxelCraft

A 3D Minecraft browser clone built with Three.js, Vite, and TypeScript.

## Deployment on Render

This project is configured to be deployed easily on Render as a Static Site. 
A `render.yaml` file is included for Infrastructure as Code deployment.

### Manual Render Dashboard Settings
If deploying manually via the Render dashboard, use these settings:
- **Environment**: Static Site
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
