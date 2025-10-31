import React from 'react';
import { Link } from 'react-router-dom';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { DsObj } from './ProductContext';
import Icon from '../../../images/Icon.png';
import './ProductRegistrationPage.less';

type DatasetSelectBrowseProps = {
    datasetValue: string[];
};
export const DatasetSelectBrowse = ({ datasetValue }: DatasetSelectBrowseProps) => {
    const dataVal = datasetValue.map((element) => {
        const resultObj: DsObj = JSON.parse(element);
        return (
            <div className="dataset-select-browse">
                {resultObj?.ownerError && resultObj?.ownerError.length > 0 && (
                    <img className="dataset-select-img" src={Icon} alt="icon" />
                )}

                <Link to={`/dataset/${urlEncodeUrn(resultObj?.urn)}`} target="_blank">
                    <span className="dataset-select-name">
                        {resultObj?.displayName.length > 55
                            ? `${resultObj?.displayName.slice(0, 51)}...`
                            : resultObj?.displayName}
                        <br />
                    </span>
                </Link>
            </div>
        );
    });

    return <>{dataVal}</>;
};
