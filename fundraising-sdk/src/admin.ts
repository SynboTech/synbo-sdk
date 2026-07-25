import { FundraisingClient } from './client.js'
import type {
  ContractDeployment,
  ContractDeploymentInput,
  ContractVersion,
  DeploymentState,
  LoginResponse,
  ResyncInput,
  ValidationResult,
} from './types.js'

function idPath(id: number): string {
  return encodeURIComponent(String(id))
}

export class FundraisingAdminClient extends FundraisingClient {
  async login(username: string, password: string): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      auth: false,
      body: { username, password },
    })
    if (response.token) this.setAccessToken(response.token)
    return response
  }

  async listContractVersions(): Promise<ContractVersion[]> {
    const response = await this.request<{ data: ContractVersion[] }>(
      '/api/v1/admin/contract-versions',
    )
    return response.data
  }

  async getContractVersion(id: number): Promise<ContractVersion> {
    const response = await this.request<{ data: ContractVersion }>(
      `/api/v1/admin/contract-versions/${idPath(id)}`,
    )
    return response.data
  }

  async createContractVersion(input: ContractVersion): Promise<ContractVersion> {
    const response = await this.request<{ data: ContractVersion }>(
      '/api/v1/admin/contract-versions',
      { method: 'POST', body: input },
    )
    return response.data
  }

  async updateContractVersion(id: number, input: ContractVersion): Promise<ContractVersion> {
    const response = await this.request<{ data: ContractVersion }>(
      `/api/v1/admin/contract-versions/${idPath(id)}`,
      { method: 'PUT', body: input },
    )
    return response.data
  }

  async listContractDeployments(chainId?: number): Promise<ContractDeployment[]> {
    const response = await this.request<{ data: ContractDeployment[] }>(
      '/api/v1/admin/deployments',
      { query: { chain_id: chainId } },
    )
    return response.data
  }

  async getContractDeployment(id: number): Promise<ContractDeployment> {
    const response = await this.request<{ data: ContractDeployment }>(
      `/api/v1/admin/deployments/${idPath(id)}`,
    )
    return response.data
  }

  async createContractDeployment(input: ContractDeploymentInput): Promise<ContractDeployment> {
    const response = await this.request<{ data: ContractDeployment }>(
      '/api/v1/admin/deployments',
      { method: 'POST', body: input },
    )
    return response.data
  }

  async updateContractDeployment(
    id: number,
    input: ContractDeploymentInput,
  ): Promise<ContractDeployment> {
    const response = await this.request<{ data: ContractDeployment }>(
      `/api/v1/admin/deployments/${idPath(id)}`,
      { method: 'PUT', body: input },
    )
    return response.data
  }

  async validateContractDeployment(id: number): Promise<ValidationResult> {
    const response = await this.request<{ data: ValidationResult }>(
      `/api/v1/admin/deployments/${idPath(id)}/validate`,
      { method: 'POST' },
    )
    return response.data
  }

  setContractDeploymentState(
    id: number,
    state: 'enable' | 'pause' | 'disable',
  ): Promise<DeploymentState> {
    return this.request(`/api/v1/admin/deployments/${idPath(id)}/${state}`, {
      method: 'POST',
    })
  }

  enableContractDeployment(id: number): Promise<DeploymentState> {
    return this.setContractDeploymentState(id, 'enable')
  }

  pauseContractDeployment(id: number): Promise<DeploymentState> {
    return this.setContractDeploymentState(id, 'pause')
  }

  disableContractDeployment(id: number): Promise<DeploymentState> {
    return this.setContractDeploymentState(id, 'disable')
  }

  resync(input: ResyncInput): Promise<Record<string, unknown>> {
    return this.request('/api/v1/admin/sync/resync', {
      method: 'POST',
      body: input,
    })
  }
}
