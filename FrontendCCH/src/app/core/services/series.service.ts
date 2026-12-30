import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ConstantsService } from './constants.service';
import { ResponseGet } from '../models/responses';
import { SerieConfigDto } from '../models/series';

@Injectable({
  providedIn: 'root'
})
export class SeriesService {
  private URL = ConstantsService.HTTP + 'configuracion/series';

  constructor(private http: HttpClient) {}

  getSeries(): Observable<ResponseGet<SerieConfigDto[]>> {
    return this.http.get<ResponseGet<SerieConfigDto[]>>(this.URL);
  }

  updateSeries(series: Pick<SerieConfigDto, 'IDConfiguracion' | 'Serie' | 'SerieAutomatica'>[]): Observable<ResponseGet<SerieConfigDto[]>> {
    return this.http.put<ResponseGet<SerieConfigDto[]>>(this.URL, { series });
  }

  // Siguiente folio de una serie escrita a mano.
  getNextFolio(modulo: string, serie: string): Observable<ResponseGet<number>> {
    return this.http.get<ResponseGet<number>>(`${this.URL}/${modulo}/folio`, { params: { Serie: serie } });
  }
}
