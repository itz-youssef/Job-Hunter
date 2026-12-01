FROM node:22-bookworm-slim
WORKDIR /app
COPY gateway.cjs ticket.cjs ./
USER node
EXPOSE 4100
CMD ["node", "gateway.cjs"]
