FROM node:22-slim
WORKDIR /app
COPY . .
RUN npm run build
ENV NODE_ENV=production SERVE_FRONTEND=true UPLOAD_DIR=/data/uploads
EXPOSE 5000
CMD ["npm", "start"]
