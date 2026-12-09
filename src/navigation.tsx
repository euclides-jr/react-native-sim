import React, { useState } from "react";
import {
  StackRouter,
  CommonActions,
  StackActions,
} from "@react-navigation/routers";
import { ViewHost } from "./runtime.tsx";

export function Stack({
  screens,
  initialRoute,
}: {
  screens: Record<string, React.ComponentType<any>>;
  initialRoute: string;
}) {
  const [router] = useState(() =>
    StackRouter({ initialRouteName: initialRoute }),
  );
  const [options] = useState(() => ({
    routeNames: Object.keys(screens),
    routeParamList: {},
    routeGetIdList: {},
  }));
  const [state, setState] = useState(() => router.getInitialState(options));
  const dispatch = (action: Parameters<typeof router.getStateForAction>[1]) =>
    setState((s) => {
      const next = router.getStateForAction(s, action, options);

      return next === null ? s : router.getRehydratedState(next, options);
    });
  const navigation = {
    navigate: (name: string, params?: object) =>
      dispatch(CommonActions.navigate(name, params)),
    goBack: () => dispatch(CommonActions.goBack()),
    push: (name: string) => dispatch(StackActions.push(name)),
  };

  return (
    <>
      {state.routes.map((route, index) => {
        const Screen = screens[route.name];

        return (
          <ViewHost key={route.key} hidden={index !== state.index}>
            <Screen
              navigation={navigation}
              route={route}
              focused={index === state.index}
            />
          </ViewHost>
        );
      })}
    </>
  );
}
