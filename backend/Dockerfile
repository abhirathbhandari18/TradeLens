FROM eclipse-temurin:17-jdk-jammy

WORKDIR /app
COPY . /app

RUN mkdir -p bin && javac -cp "lib/*" -d bin \
  src/com/tradelens/exceptions/*.java \
  src/com/tradelens/model/*.java \
  src/com/tradelens/dao/*.java \
  src/com/tradelens/engine/*.java \
  src/com/tradelens/util/*.java \
  src/com/tradelens/server/handlers/*.java \
  src/com/tradelens/server/*.java

EXPOSE 8080

CMD ["java", "-cp", "bin:lib/*", "com.tradelens.server.TradeLensServer"]
