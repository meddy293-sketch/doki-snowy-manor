import { handleHttpRequest } from "../server.js";

export default async function handler(req, res) {
  return handleHttpRequest(req, res);
}
