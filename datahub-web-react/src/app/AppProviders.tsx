import React from 'react';

import EntityRegistryProvider from '@app/EntityRegistryProvider';
import UserContextProvider from '@app/context/UserContextProvider';
import { NavBarProvider } from '@app/homeV2/layout/navBarRedesign/NavBarContext';
import { DownloadAsCsvProvider } from '@providers/DownloadCsvProvider';
import { MyCartProvider } from '@providers/MyCartProvider';
import SearchContextProvider from '@app/search/context/SearchContextProvider';
import { BrowserTitleProvider } from '@app/shared/BrowserTabTitleContext';
import { EducationStepsProvider } from '@providers/EducationStepsProvider';
import QuickFiltersProvider from '@providers/QuickFiltersProvider';
import AppConfigProvider from '@src/AppConfigProvider';

interface Props {
    children: React.ReactNode;
}

export default function AppProviders({ children }: Props) {
    return (
        <AppConfigProvider>
            <UserContextProvider>
                <EntityRegistryProvider>
                    <BrowserTitleProvider>
                        <EducationStepsProvider>
                            <DownloadAsCsvProvider>
                                <MyCartProvider>
                                    <QuickFiltersProvider>
                                <SearchContextProvider>
                                    <NavBarProvider>{children}</NavBarProvider>
                                </SearchContextProvider>
                                    </QuickFiltersProvider>
                                </MyCartProvider>
                            </DownloadAsCsvProvider>
                        </EducationStepsProvider>
                    </BrowserTitleProvider>
                </EntityRegistryProvider>
            </UserContextProvider>
        </AppConfigProvider>
    );
}
