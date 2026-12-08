import { Injectable, Service } from '@angular/core';
import { ConstantsService } from './constants.service';
import { HttpClient } from '@angular/common/http';
import { ResponseGet, ResponsePPD } from '../models/responses';
import { CreateTransfer, getTransfersdto } from '../models/transfers';
import { Observable } from 'rxjs';
import { getPurchaseDto } from '../models/purchases';

@Injectable({
  providedIn: 'root'
})
export class TransfersService {
  private URL = ConstantsService.HTTP + "traspasos/";

  constructor (private http: HttpClient) {}

  createTransfer(transfer: CreateTransfer): Observable<ResponsePPD>{
    return this.http.post<ResponsePPD>(this.URL + "creartraspaso", transfer);
  }

  getTransfers(): Observable<ResponseGet<getTransfersdto[]>>{
    return this.http.get<ResponseGet<getTransfersdto[]>>(this.URL + 'obtenertraspasos')
  }

  getTransfer(IDTransfer: number): Observable<ResponseGet<getTransfersdto>>{
    return this.http.get<ResponseGet<getTransfersdto>>(this.URL + 'vertraspaso/' + IDTransfer)
  }

  cancelTransfer(IDTraspaso: number): Observable<ResponsePPD>{
    return this.http.put<ResponsePPD>(`${this.URL}${IDTraspaso}/cancelar`, {});
  }

  deleteTransfer(IDTraspaso: number): Observable<ResponsePPD>{
    return this.http.delete<ResponsePPD>(`${this.URL}eliminartraspaso/${IDTraspaso}`);
  }

}
