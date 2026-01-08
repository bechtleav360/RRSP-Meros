import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import { LessonsLearnedEntity } from './Meros.PortfolioExt.LessonsLearned';


export namespace LessonsLearnedClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(LessonsLearnedEntity, m => import('./Templates/LessonsLearned'), {
    }));

    Constructor.registerConstructor(LessonsLearnedEntity, props => LessonsLearnedEntity.New({ domain: props?.domain, type: 'BestPractice' }));
  }

  export namespace API {


  }
}

