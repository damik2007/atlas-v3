import { apiFetch } from './client.js';

export async function listCompanies() {
  return apiFetch('/api/companies');
}

export async function getCompany(id) {
  return apiFetch(`/api/companies/${id}`);
}

export async function createCompany(companyData) {
  return apiFetch('/api/companies', {
    method: 'POST',
    body: JSON.stringify(companyData),
  });
}

export async function updateCompany(id, companyData) {
  return apiFetch(`/api/companies/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(companyData),
  });
}

export async function putCompany(id, companyData) {
  return apiFetch(`/api/companies/${id}`, {
    method: 'PUT',
    body: JSON.stringify(companyData),
  });
}

export async function deleteCompany(id) {
  return apiFetch(`/api/companies/${id}`, {
    method: 'DELETE',
  });
}
