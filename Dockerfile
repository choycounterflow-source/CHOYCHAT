FROM node:22-slim
WORKDIR /app

# Install dependencies (including devDependencies for Vite + PWA build)
COPY package.json package-lock.json* .npmrc ./
RUN npm install --include=dev --legacy-peer-deps --no-audit --no-fund --loglevel=error

# Copy app source and build production bundle (dist/ + PWA manifest & SW)
COPY . .
RUN NODE_OPTIONS="--max-old-space-size=2048" npm run build

# Cloud Run & Render production runtime settings (Render overrides PORT via render.yaml)
ENV NODE_ENV=production
ENV PORT=7860
ENV HOST=0.0.0.0
ENV DISABLE_HMR=true
ENV APP_NAME="Choy Chat"
ENV APP_VERSION="2.6.0"
ENV APP_URL="https://choychat.onrender.com"
ENV STORAGE_PROVIDER="Supabase Cloud Storage"
ENV STORAGE_QUOTA_GB="1"
ENV SUPABASE_BUCKET="choychat-media"
ENV SUPABASE_PRIVATE_KYC_BUCKET="choychat-private-kyc"
ENV R2_BUCKET="choychat"
ENV PWA_THEME_COLOR="#022c22"
ENV CACHE_MODE="lightweight-auto"

EXPOSE 7860

CMD ["node", "server.ts"]
