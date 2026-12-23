import { createProductDto, editProductDto, getproductDto, getproductsDto } from './../models/products';
import { Injectable } from "@angular/core";
import { ConstantsService } from "./constants.service";
import { HttpClient } from "@angular/common/http";
import { Observable } from "rxjs";
import { ResponseGet, ResponsePPD } from "../models/responses";

@Injectable({providedIn: 'root'})

export class ProductsService{

  private URL = ConstantsService.HTTP+'catalogs/';

  constructor(private http: HttpClient){}

    getProducts(): Observable<ResponseGet<getproductsDto[]>>{
      return this.http.get<ResponseGet<getproductsDto[]>>(this.URL+'productos');
    }

    createproduct(product: createProductDto): Observable<ResponsePPD & { data?: { IDProducto: number } }>{
      return this.http.post<ResponsePPD & { data?: { IDProducto: number } }>(this.URL + "registrarproducto", product );
    }

    getProduct(IDProducto:number): Observable<ResponseGet<getproductDto>>{
      return this.http.get<ResponseGet<getproductDto>>(this.URL + 'verproducto/'+ IDProducto );
    }

    deleteProduct(IDproducto:number): Observable<ResponsePPD>{
      return this.http.delete<ResponsePPD>(this.URL + 'eliminarproducto/' + IDproducto);
    }

    editProduct(product: editProductDto):Observable<ResponsePPD>{
      return this.http.put<ResponsePPD>( `${this.URL}actualizarproducto/${product.IDProducto}`, product
      );
    }
}
