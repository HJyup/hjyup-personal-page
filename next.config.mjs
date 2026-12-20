/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Placeholder travel photos from Lorem Picsum, until the real ones are in.
    remotePatterns: [new URL('https://picsum.photos/id/**')],
  },
};

export default nextConfig;
