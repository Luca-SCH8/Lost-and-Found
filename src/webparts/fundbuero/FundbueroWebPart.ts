import { Version } from '@microsoft/sp-core-library';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { SPHttpClient, type ISPHttpClientOptions, type SPHttpClientResponse } from '@microsoft/sp-http';
import { SPPermission } from '@microsoft/sp-page-context';

import { starteApp } from './app/App';

export default class FundbueroWebPart extends BaseClientSideWebPart<Record<string, never>> {
  private _aufraeumen: (() => void) | undefined;

  public render(): void {
    // SharePoint ruft render() mehrmals auf, die App zeichnet sich selbst neu
    if (this._aufraeumen) return;
    const behaelter: HTMLDivElement = document.createElement('div');
    this.domElement.replaceChildren(behaelter);

    const { web, user } = this.context.pageContext;
    const basis: string = web.absoluteUrl.replace(/\/$/, '');
    const http: SPHttpClient = this.context.spHttpClient;
    this._aufraeumen = starteApp(behaelter, {
      name: user.displayName,
      darfEinrichten: web.permissions.hasPermission(SPPermission.managePermissions),
      holen: (pfad: string, optionen: ISPHttpClientOptions & { method: string }): Promise<SPHttpClientResponse> => {
        const url: string = /^https:/.test(pfad) ? pfad : `${basis}/${pfad}`;
        return optionen.method === 'GET'
          ? http.get(url, SPHttpClient.configurations.v1, optionen)
          : http.post(url, SPHttpClient.configurations.v1, optionen);
      }
    });
  }

  protected onDispose(): void {
    this._aufraeumen?.();
    this._aufraeumen = undefined;
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }
}
