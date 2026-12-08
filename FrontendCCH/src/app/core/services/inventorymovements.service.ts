import { Injectable } from '@angular/core';
import { ConstantsService } from './constants.service';
import { HttpClient } from '@angular/common/http';
import { CreateInventoryMovement, getInventoryMovementDto } from '../models/inventorymovements';
import { Observable } from 'rxjs';
import { ResponseGet, ResponsePPD } from '../models/responses';

@Injectable({
  providedIn: 'root'
})

export class InventoryMovementsService{
  private URL = ConstantsService.HTTP + "movimientosinv/";

  constructor (private http: HttpClient) {}

  createMovement(movement: CreateInventoryMovement): Observable<ResponsePPD>{
    return this.http.post<ResponsePPD>(this.URL + "crearmovimiento", movement);
  }

  getMovements(): Observable<ResponseGet<getInventoryMovementDto[]>>{
    return this.http.get<ResponseGet<getInventoryMovementDto[]>>(this.URL + 'obtenermovimientos');
  }

  getMovement(IDMovementInventory: number): Observable<ResponseGet<getInventoryMovementDto>>{
    return this.http.get<ResponseGet<getInventoryMovementDto>>(this.URL + 'vermovimiento/' +IDMovementInventory);
  }

  cancelMovement(IDMovementInventory: number): Observable<ResponsePPD>{
    return this.http.put<ResponsePPD>(`${this.URL}${IDMovementInventory}/cancelar`, {});
  }

  deleteMovement(IDMovementInventory: number): Observable<ResponsePPD>{
    return this.http.delete<ResponsePPD>(`${this.URL}eliminarmovimiento/${IDMovementInventory}`);
  }
}