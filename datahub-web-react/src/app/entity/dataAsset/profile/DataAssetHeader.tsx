import React from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import { NewStyledButton } from '@src/app/shared/styleUtils';
import { EditOutlined } from '@ant-design/icons';
import { DataAsset, EntityType, DataAssetStatus } from '../../../../types.generated';
import ShareButton from '../../../shared/share/ShareButton';
import { useEntityData } from '../../shared/EntityContext';
import EntityHeaderLoadingSection from '../../shared/containers/profile/header/EntityHeaderLoadingSection';
import DataAssetName from './DataAssetName';
import DataAssetPlatformContent from './DataAssetPlatformContent';
import { urlEncodeUrn } from '../../shared/utils';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';

const TitleWrapper = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: left;
    align-items: center;

    .ant-typography-edit-content {
        padding-top: 7px;
        margin-left: 15px;
    }
`;

const BriefDescription = styled.div`
    color: rgba(0, 0, 0, 1);
    margin-top: 4px;
    margin-bottom: 8px;
    font-family: Graphik UHG;
    font-size: 14px;
`;

const HeaderContainer = styled.div`
    display: flex;
    flex-direction: row;
    align-items: space-between;
    margin-bottom: 4px;
`;

const MainHeaderContent = styled.div`
    flex: 1;
    width: 70%;

    .entityCount {
        margin: 5px 0 -4px 0;
    }
`;

const SideHeaderContent = styled.div`
    display: flex;
    flex-direction: row;
`;

const TopButtonsWrapper = styled.div`
    display: flex;
    justify-content: flex-end;
    margin-bottom: 8px;
`;

type Props = {
    isNameEditable?: boolean;
    dataAsset: DataAsset;
};

export const DataAssetHeader = ({ dataAsset, isNameEditable }: Props) => {
    const { loading } = useEntityData();
    const history = useHistory();

    const entityName = dataAsset?.properties?.name || '';
    const briefDescription = dataAsset?.properties?.briefDescription || '';

    const editDataAsset = () => {
        const dataAssetEditUrl = `/data-forge/dataAssetRegistration/${urlEncodeUrn(dataAsset?.urn)}`;
        history.push(dataAssetEditUrl);
    };

    const me = useGetAuthenticatedUser();
    const isOwner= dataAsset?.ownership?.owners?.some(
        ({ owner }: any) => owner?.properties?.email === me?.corpUser?.properties?.email
    );
    const isDeniedAsset = dataAsset?.properties?.dataAssetStatus === DataAssetStatus.Denied || false;
    // allow editing if the user is the owner and the asset is not in denied status
    const isEditable = isOwner && !isDeniedAsset;

    return (
        <>
            <HeaderContainer>
                <MainHeaderContent>
                    {(loading && <EntityHeaderLoadingSection />) || (
                        <>
                            <DataAssetPlatformContent dataAsset={dataAsset} />
                            <TitleWrapper>
                                <DataAssetName dataAsset={dataAsset} />
                            </TitleWrapper>
                            <BriefDescription>{briefDescription}</BriefDescription>
                        </>
                    )}
                </MainHeaderContent>
                <SideHeaderContent>
                    <TopButtonsWrapper>
                        <ShareButton entityType={EntityType.DataAsset} urn={dataAsset?.urn} name={entityName} />
                    </TopButtonsWrapper>
                    {(isEditable &&
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            icon={<EditOutlined/>}
                            id="data-asset-detail-edit-button"
                            style={{ marginLeft: "10px", fontFamily: "Enterprise Sans VF" }}
                            onClick={editDataAsset}
                        >
                            Edit
                        </NewStyledButton>
                    )}
                </SideHeaderContent>
            </HeaderContainer>
        </>
    );
};
