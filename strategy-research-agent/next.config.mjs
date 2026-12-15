/** @type {import('next').NextConfig} */
const nextConfig = {
  // pptxgenjs is a Node library; keep it out of the server bundle.
  serverExternalPackages: ["pptxgenjs"],
};

export default nextConfig;
