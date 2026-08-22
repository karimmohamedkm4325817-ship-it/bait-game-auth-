export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405 });
    }

    try {
      const body = await request.json();

      const socketId = body.socket_id;
      const channelName = body.channel_name;
      const channelData = body.channel_data;

      if (!socketId || !channelName) {
        return Response.json(
          { error: "Missing socket_id or channel_name" },
          { status: 400 }
        );
      }

      let stringToSign = `${socketId}:${channelName}`;

      if (channelData) {
        stringToSign += `:${channelData}`;
      }

      const encoder = new TextEncoder();

      const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(env.APINATOR_APP_SECRET),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );

      const signatureBuffer = await crypto.subtle.sign(
        "HMAC",
        key,
        encoder.encode(stringToSign)
      );

      const signature = Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      const response = {
        auth: `app_f96e96143ca0973612fc4f59ad960d22513b4e77:${signature}`
      };

      if (channelData) {
        response.channel_data = channelData;
      }

      return Response.json(response);
    } catch (error) {
      return Response.json(
        { error: "Invalid request" },
        { status: 400 }
      );
    }
  }
};
