import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/agent-api", async (importOriginal) => ({
	...(await importOriginal<typeof import("@/lib/agent-api")>()),
	acpBridgeStatusQueryOptions: () => ({
		queryKey: ["acp-status"],
		queryFn: async () => ({ connected: false }),
	}),
}));

import { AcpBridgeSetup } from "./acp-bridge-setup";

function renderWithServer(server: string) {
	const run = `paca-acp-bridge run --agent-id a1 --server ${server}`;
	render(
		<QueryClientProvider client={new QueryClient()}>
			<AcpBridgeSetup
				projectId="p1"
				agentId="a1"
				acpProvider="claude-code"
				hasToken
				hasKey={false}
				canWrite
				onTokenGenerated={() => {}}
				initialToken={{
					token: "t",
					run_command: `PACA_ACP_TOKEN=t ${run}`,
					run_command_powershell: `$env:PACA_ACP_TOKEN='t'; ${run}`,
				}}
			/>
		</QueryClientProvider>,
	);
}

describe("AcpBridgeSetup plaintext warning", () => {
	it.each([
		"http://192.168.1.10",
		"http://paca.lan:8080",
		"ws://paca.lan",
	])("warns for %s and leaves the opt-out to the user", (server) => {
		renderWithServer(server);
		expect(screen.getByRole("alert")).toHaveTextContent("--allow-insecure");
		expect(screen.getByText(/^PACA_ACP_TOKEN=t/)).not.toHaveTextContent(
			"--allow-insecure",
		);
	});

	it.each([
		"https://paca.example.com",
		"http://localhost",
		"http://127.0.0.1:3000",
		"http://[::1]:3000",
	])("does not warn for %s", (server) => {
		renderWithServer(server);
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});
});
