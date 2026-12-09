import dotenv from 'dotenv';
import { Sequelize } from 'sequelize';

dotenv.config();

const PUERTO_POR_SISTEMA = {
  darwin: 8889,
  linux: 3306,
};

export const sistema = process.platform === 'darwin' ? 'macOS' : process.platform;

const isTest = process.env.NODE_ENV == 'test';

export const dbConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || PUERTO_POR_SISTEMA[process.platform] || 3306,
  database: isTest
    ? process.env.DB_NAME_TEST || 'crud_spi_test'
    : process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
};

const sequelize = new Sequelize(dbConfig.database, dbConfig.username, dbConfig.password, {
  host: dbConfig.host,
  port: dbConfig.port,
  dialect: 'mysql',
  logging: false,
});

export default sequelize;
