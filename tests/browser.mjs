// Opt in on Linux hosts with a Vulkan driver. Otherwise use Chromium software WebGL.
export const args = process.env.OBC_VULKAN
  ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist']
  : ['--enable-unsafe-swiftshader']
