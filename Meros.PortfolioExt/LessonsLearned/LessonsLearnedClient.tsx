import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Constructor } from '../../../Framework/Signum/React/Constructor';
import { LessonsLearnedEntity } from './Meros.PortfolioExt.LessonsLearned';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { SearchMessage } from '@framework/Signum.Entities';


export namespace LessonsLearnedClient {

  export function start(options: { routes: RouteObject[] }): void {

    Navigator.addSettings(new EntitySettings(LessonsLearnedEntity, m => import('./Templates/LessonsLearned'), {
    }));

    Constructor.registerConstructor(LessonsLearnedEntity, props => LessonsLearnedEntity.New({ domain: props?.domain, type: 'BestPractice' }));

    Finder.addSettings({
      queryName: LessonsLearnedEntity,
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: LessonsLearnedEntity.token(l => l.title), operation: "Contains" },
            { token: LessonsLearnedEntity.token(l => l.entity.description), operation: "Contains" },
            { token: LessonsLearnedEntity.token(l => l.entity.resolution), operation: "Contains" },
          ]
        },
      ]
    });
  }

  export namespace API {


  }
}

